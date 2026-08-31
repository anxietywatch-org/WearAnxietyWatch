package com.anxietywatch.wear.storage

import android.content.ContentValues
import android.content.Context
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper
import com.anxietywatch.wear.domain.BaselineSnapshot
import com.anxietywatch.wear.domain.DerivedFeatures
import com.anxietywatch.wear.domain.MonitoringState
import com.anxietywatch.wear.domain.PendingEvent
import com.anxietywatch.wear.domain.SensorReading
import com.anxietywatch.wear.domain.UserResponse
import org.json.JSONArray
import org.json.JSONObject
import java.util.UUID

enum class SyncState {
    QUEUED,
    SENT,
    CONFIRMED,
    FAILED,
    REJECTED_PERMANENT,
}

data class StoredTelemetry(
    val id: String,
    val capturedAtEpochMillis: Long,
    val type: String,
    val payload: String,
)

data class StoredBatch(
    val batchId: String,
    val fromMillis: Long,
    val toMillis: Long,
    val state: SyncState,
    val payload: String,
    val attempts: Int,
    val nextAttemptAt: Long,
    val remoteAck: Boolean,
)

data class StoredEventOperation(
    val kind: String,
    val event: PendingEvent,
)

data class PendingMobilePairing(
    val nonce: String,
    val sourceNodeId: String,
    val expiresAtMillis: Long,
)

class WearDatabase(context: Context) : SQLiteOpenHelper(
    context,
    DATABASE_NAME,
    null,
    DATABASE_VERSION,
) {
    override fun onCreate(db: SQLiteDatabase) {
        db.execSQL(
            """
            CREATE TABLE telemetry (
                id TEXT PRIMARY KEY,
                captured_at INTEGER NOT NULL,
                type TEXT NOT NULL,
                payload TEXT NOT NULL,
                sync_state TEXT NOT NULL DEFAULT 'QUEUED',
                attempts INTEGER NOT NULL DEFAULT 0,
                batch_id TEXT
            )
            """.trimIndent(),
        )
        db.execSQL("CREATE INDEX telemetry_sync_idx ON telemetry(sync_state, captured_at)")
        db.execSQL(
            """
            CREATE TABLE sync_batches (
                batch_id TEXT PRIMARY KEY,
                from_millis INTEGER NOT NULL,
                to_millis INTEGER NOT NULL,
                state TEXT NOT NULL DEFAULT 'SENT',
                payload TEXT NOT NULL,
                attempts INTEGER NOT NULL DEFAULT 0,
                next_attempt_at INTEGER NOT NULL DEFAULT 0,
                remote_ack INTEGER NOT NULL DEFAULT 0
            )
            """.trimIndent(),
        )
        db.execSQL("CREATE INDEX batches_idx ON sync_batches(state, next_attempt_at)")
        db.execSQL(
            """
CREATE TABLE events (
                kind TEXT NOT NULL,
                id TEXT NOT NULL,
                started_at INTEGER NOT NULL,
                ended_at INTEGER,
                state TEXT NOT NULL,
                trigger_score REAL NOT NULL,
                rules_version TEXT NOT NULL,
                user_response TEXT,
                sos_status TEXT,
                features_json TEXT,
                baseline_json TEXT,
                sync_state TEXT NOT NULL DEFAULT 'QUEUED',
                attempts INTEGER NOT NULL DEFAULT 0,
                next_attempt_at INTEGER NOT NULL DEFAULT 0,
                remote_ack INTEGER NOT NULL DEFAULT 0,
                PRIMARY KEY (kind, id)
            )
            """.trimIndent(),
        )
        db.execSQL("CREATE INDEX events_sync_idx ON events(sync_state, next_attempt_at)")
        db.execSQL(
            """
            CREATE TABLE baseline (
                name TEXT PRIMARY KEY,
                sample_count INTEGER NOT NULL,
                mean_hr REAL NOT NULL,
                m2_hr REAL NOT NULL,
                updated_at INTEGER NOT NULL
            )
            """.trimIndent(),
        )
        db.execSQL(
            """
            CREATE TABLE settings (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            )
            """.trimIndent(),
        )
    }

    override fun onUpgrade(db: SQLiteDatabase, oldVersion: Int, newVersion: Int) {
        if (oldVersion < 2) {
            db.execSQL("ALTER TABLE telemetry ADD COLUMN batch_id TEXT")
            db.execSQL("UPDATE telemetry SET sync_state = 'queued' WHERE sync_state = 'pending'")
            db.execSQL("UPDATE telemetry SET sync_state = 'confirmed' WHERE sync_state = 'synced'")
            db.execSQL(
                """
                CREATE TABLE sync_batches (
                    batch_id TEXT PRIMARY KEY,
                    from_millis INTEGER NOT NULL,
                    to_millis INTEGER NOT NULL,
                    state TEXT NOT NULL DEFAULT 'sent',
                    payload TEXT NOT NULL,
                    attempts INTEGER NOT NULL DEFAULT 0,
                    next_attempt_at INTEGER NOT NULL DEFAULT 0,
                    remote_ack INTEGER NOT NULL DEFAULT 0
                )
                """.trimIndent(),
            )
            db.execSQL("CREATE INDEX batches_idx ON sync_batches(state, next_attempt_at)")
            db.execSQL(
                "ALTER TABLE events ADD COLUMN sync_state TEXT NOT NULL DEFAULT 'queued'",
            )
            db.execSQL(
                "ALTER TABLE events ADD COLUMN attempts INTEGER NOT NULL DEFAULT 0",
            )
            db.execSQL(
                "ALTER TABLE events ADD COLUMN next_attempt_at INTEGER NOT NULL DEFAULT 0",
            )
            db.execSQL(
                "ALTER TABLE events ADD COLUMN remote_ack INTEGER NOT NULL DEFAULT 0",
            )
        }
        if (oldVersion < 3) {
            // Normaliza los estados a los nombres del enum SyncState (upper case).
            // Las consultas filtran por SyncState.QUEUED.name etc., por lo que los
            // valores en minúsculas ('pending', 'queued', ...) dejaban la telemetría
            // atascada sin salir nunca del reloj.
            db.execSQL("UPDATE telemetry SET sync_state = 'QUEUED' WHERE sync_state IN ('pending', 'queued')")
            db.execSQL("UPDATE telemetry SET sync_state = 'CONFIRMED' WHERE sync_state IN ('synced', 'confirmed')")
            db.execSQL("UPDATE events SET sync_state = 'QUEUED' WHERE sync_state IN ('pending', 'queued')")
            db.execSQL("UPDATE events SET sync_state = 'CONFIRMED' WHERE sync_state IN ('synced', 'confirmed')")
            db.execSQL("UPDATE sync_batches SET state = 'SENT' WHERE state IN ('sent', 'queued')")
            db.execSQL("UPDATE sync_batches SET state = 'CONFIRMED' WHERE state = 'confirmed'")
            db.execSQL("UPDATE sync_batches SET state = 'FAILED' WHERE state = 'failed'")
        }
        if (oldVersion < 4) {
            db.execSQL(
                """
                CREATE TABLE events_v4 (
                    kind TEXT NOT NULL,
                    id TEXT NOT NULL,
                    started_at INTEGER NOT NULL,
                    ended_at INTEGER,
                    state TEXT NOT NULL,
                    trigger_score REAL NOT NULL,
                    rules_version TEXT NOT NULL,
                    user_response TEXT,
                    sos_status TEXT,
                    sync_state TEXT NOT NULL DEFAULT 'QUEUED',
                    attempts INTEGER NOT NULL DEFAULT 0,
                    next_attempt_at INTEGER NOT NULL DEFAULT 0,
                    remote_ack INTEGER NOT NULL DEFAULT 0,
                    PRIMARY KEY (kind, id)
                )
                """.trimIndent(),
            )
            db.execSQL(
                """
                INSERT INTO events_v4 (
                    kind, id, started_at, ended_at, state, trigger_score,
                    rules_version, user_response, sos_status, sync_state,
                    attempts, next_attempt_at, remote_ack
                )
                SELECT
                    CASE WHEN user_response = 'SOS_CANCELLED' THEN 'sos-cancel' ELSE 'sos' END,
                    id, started_at, ended_at, state, trigger_score,
                    rules_version, user_response, sos_status, sync_state,
                    attempts, next_attempt_at, remote_ack
                FROM events
                """.trimIndent(),
            )
db.execSQL("DROP TABLE events")
            db.execSQL("ALTER TABLE events_v4 RENAME TO events")
            db.execSQL("CREATE INDEX events_sync_idx ON events(sync_state, next_attempt_at)")
        }
        if (oldVersion < 5) {
            // Snapshot de la detección para construir ground truth: el evento
            // detectado conserva las features y el baseline de la ventana que
            // disparó USER_VALIDATION. Columnas opcionales; el SOS manual no
            // las rellena.
            db.execSQL("ALTER TABLE events ADD COLUMN features_json TEXT")
            db.execSQL("ALTER TABLE events ADD COLUMN baseline_json TEXT")
        }
    }

    @Synchronized
    fun insertReading(reading: SensorReading): String {
        val id = UUID.randomUUID().toString()
        val values = ContentValues().apply {
            put("id", id)
            put("captured_at", reading.capturedAtEpochMillis)
            put("type", reading.typeName())
            put("payload", reading.toJson().toString())
            put("sync_state", SyncState.QUEUED.name)
        }
        writableDatabase.insertOrThrow("telemetry", null, values)
        trimTelemetry()
        return id
    }

    @Synchronized
    fun clearBaseline() {
        writableDatabase.delete("baseline", "name = ?", arrayOf(BASELINE_NAME))
    }

    @Synchronized
    fun pendingTelemetry(limit: Int = 50): List<StoredTelemetry> {
        val safeLimit = limit.coerceIn(1, 100)
        readableDatabase.query(
            "telemetry",
            arrayOf("id", "captured_at", "type", "payload"),
            "sync_state IN (?, ?)",
            arrayOf(SyncState.QUEUED.name, SyncState.FAILED.name),
            null,
            null,
            "captured_at ASC",
            safeLimit.toString(),
        ).use { cursor ->
            val rows = mutableListOf<StoredTelemetry>()
            while (cursor.moveToNext()) {
                rows += StoredTelemetry(
                    id = cursor.getString(0),
                    capturedAtEpochMillis = cursor.getLong(1),
                    type = cursor.getString(2),
                    payload = cursor.getString(3),
                )
            }
            return rows
        }
    }

    @Synchronized
    fun markTelemetrySent(ids: List<String>, batchId: String) {
        if (ids.isEmpty()) return
        writableDatabase.beginTransaction()
        try {
            ids.forEach { id ->
                val values = ContentValues().apply {
                    put("sync_state", SyncState.SENT.name)
                    put("batch_id", batchId)
                }
                writableDatabase.update("telemetry", values, "id = ?", arrayOf(id))
            }
            writableDatabase.setTransactionSuccessful()
        } finally {
            writableDatabase.endTransaction()
        }
    }

    @Synchronized
    fun markTelemetryConfirmedByBatch(batchId: String) {
        val values = ContentValues().apply { put("sync_state", SyncState.CONFIRMED.name) }
        writableDatabase.update("telemetry", values, "batch_id = ?", arrayOf(batchId))
    }

    @Synchronized
    fun markTelemetryFailed(ids: List<String>) {
        if (ids.isEmpty()) return
        writableDatabase.beginTransaction()
        try {
            ids.forEach { id ->
                val values = ContentValues().apply { put("sync_state", SyncState.FAILED.name) }
                writableDatabase.update("telemetry", values, "id = ?", arrayOf(id))
            }
            writableDatabase.setTransactionSuccessful()
        } finally {
            writableDatabase.endTransaction()
        }
    }

    @Synchronized
    fun upsertBatch(batch: StoredBatch) {
        val values = ContentValues().apply {
            put("batch_id", batch.batchId)
            put("from_millis", batch.fromMillis)
            put("to_millis", batch.toMillis)
            put("state", batch.state.name)
            put("payload", batch.payload)
            put("attempts", batch.attempts)
            put("next_attempt_at", batch.nextAttemptAt)
            put("remote_ack", if (batch.remoteAck) 1 else 0)
        }
        writableDatabase.insertWithOnConflict(
            "sync_batches",
            null,
            values,
            SQLiteDatabase.CONFLICT_REPLACE,
        )
    }

    @Synchronized
    internal fun batchById(batchId: String): StoredBatch? = readableDatabase.query(
        "sync_batches",
        arrayOf("batch_id", "from_millis", "to_millis", "state", "payload", "attempts", "next_attempt_at", "remote_ack"),
        "batch_id = ?",
        arrayOf(batchId),
        null,
        null,
        null,
        "1",
    ).use { cursor ->
        if (!cursor.moveToFirst()) return null
        StoredBatch(
            batchId = cursor.getString(0),
            fromMillis = cursor.getLong(1),
            toMillis = cursor.getLong(2),
            state = SyncState.valueOf(cursor.getString(3)),
            payload = cursor.getString(4),
            attempts = cursor.getInt(5),
            nextAttemptAt = cursor.getLong(6),
            remoteAck = cursor.getInt(7) == 1,
        )
    }

    @Synchronized
    fun pendingBatches(now: Long): List<StoredBatch> = readableDatabase.query(
        "sync_batches",
        arrayOf("batch_id", "from_millis", "to_millis", "state", "payload", "attempts", "next_attempt_at", "remote_ack"),
        "state IN (?, ?) AND next_attempt_at <= ?",
        arrayOf(SyncState.SENT.name, SyncState.FAILED.name, now.toString()),
        null,
        null,
        "next_attempt_at ASC",
    ).use { cursor ->
        val rows = mutableListOf<StoredBatch>()
        while (cursor.moveToNext()) {
            rows += StoredBatch(
                batchId = cursor.getString(0),
                fromMillis = cursor.getLong(1),
                toMillis = cursor.getLong(2),
                state = SyncState.valueOf(cursor.getString(3)),
                payload = cursor.getString(4),
                attempts = cursor.getInt(5),
                nextAttemptAt = cursor.getLong(6),
                remoteAck = cursor.getInt(7) == 1,
            )
        }
        rows
    }

    @Synchronized
    fun markBatchConfirmed(batchId: String) {
        val values = ContentValues().apply {
            put("state", SyncState.CONFIRMED.name)
            put("remote_ack", 1)
        }
        writableDatabase.update("sync_batches", values, "batch_id = ?", arrayOf(batchId))
    }

    @Synchronized
    fun markBatchRejectedPermanent(batchId: String): Boolean {
        val values = ContentValues().apply {
            put("state", SyncState.REJECTED_PERMANENT.name)
            put("remote_ack", 0)
        }
        val updated = writableDatabase.update("sync_batches", values, "batch_id = ?", arrayOf(batchId))
        if (updated == 0) return false
        writableDatabase.update(
            "telemetry",
            ContentValues().apply { put("sync_state", SyncState.REJECTED_PERMANENT.name) },
            "batch_id = ?",
            arrayOf(batchId),
        )
        return true
    }

    @Synchronized
    fun markBatchFailed(batchId: String, attempts: Int, nextAttemptAt: Long) {
        val values = ContentValues().apply {
            put("state", SyncState.FAILED.name)
            put("attempts", attempts)
            put("next_attempt_at", nextAttemptAt)
        }
        writableDatabase.update("sync_batches", values, "batch_id = ?", arrayOf(batchId))
    }

    @Synchronized
    fun pendingCount(): Int = readableDatabase.rawQuery(
        "SELECT COUNT(*) FROM telemetry WHERE sync_state IN (?, ?)",
        arrayOf(SyncState.QUEUED.name, SyncState.FAILED.name),
    ).use { cursor -> if (cursor.moveToFirst()) cursor.getInt(0) else 0 }

@Synchronized
    fun insertSuspectedEventOnce(event: PendingEvent): Boolean {
        // INSERT-ONCE for immutable suspected transport snapshot.
        // Uses CONFLICT_IGNORE so the immutable detector snapshot (features, baseline, state, score, etc.)
        // is written exactly once. Transport metadata (sync_state, attempts, next_attempt_at) is
        // managed separately via markEventSent/markEventConfirmed/markEventFailed.
        val values = ContentValues().apply {
            put("kind", EVENT_KIND_SUSPECTED)
            put("id", event.id)
            put("started_at", event.startedAtEpochMillis)
            event.endedAtEpochMillis?.let { put("ended_at", it) }
            put("state", event.state.name)
            put("trigger_score", event.triggerScore)
            put("rules_version", event.rulesVersion)
            event.features?.let { put("features_json", featuresJson(it).toString()) }
            event.baseline?.let { put("baseline_json", baselineJson(it).toString()) }
            put("sync_state", SyncState.QUEUED.name)
            put("attempts", 0)
            put("next_attempt_at", 0L)
        }
        val rowsAffected = writableDatabase.insertWithOnConflict(
            "events",
            null,
            values,
            SQLiteDatabase.CONFLICT_IGNORE,
        )
        return rowsAffected > 0
    }

    @Synchronized
    fun upsertSuspectedEvent(event: PendingEvent) {
        upsertEventRow(event, EVENT_KIND_SUSPECTED)
    }

    @Synchronized
    fun upsertDecisionEvent(event: PendingEvent) {
        upsertEventRow(event, EVENT_KIND_DECISION)
    }

    @Synchronized
    fun upsertSosEvent(event: PendingEvent) {
        upsertEventRow(event, EVENT_KIND_SOS)
    }

    @Synchronized
    fun upsertSosCancelEvent(event: PendingEvent) {
        upsertEventRow(event, EVENT_KIND_SOS_CANCEL)
    }

    @Synchronized
    private fun upsertEventRow(event: PendingEvent, kind: String) {
        val existing = eventSyncState(kind, event.id)
        val values = ContentValues().apply {
            put("kind", kind)
            put("id", event.id)
            put("started_at", event.startedAtEpochMillis)
            event.endedAtEpochMillis?.let { put("ended_at", it) }
            put("state", event.state.name)
            put("trigger_score", event.triggerScore)
            put("rules_version", event.rulesVersion)
            event.userResponse?.let { put("user_response", it.name) }
            event.sosStatus?.let { put("sos_status", it) }
            event.features?.let { put("features_json", featuresJson(it).toString()) }
            event.baseline?.let { put("baseline_json", baselineJson(it).toString()) }
            put("sync_state", existing?.first ?: SyncState.QUEUED.name)
            put("attempts", existing?.second ?: 0)
            put("next_attempt_at", existing?.third ?: 0L)
        }
        writableDatabase.insertWithOnConflict(
            "events",
            null,
            values,
            SQLiteDatabase.CONFLICT_REPLACE,
        )
    }

    @Synchronized
    private fun eventSyncState(kind: String, eventId: String): Triple<String, Int, Long>? =
        readableDatabase.query(
            "events",
            arrayOf("sync_state", "attempts", "next_attempt_at"),
            "kind = ? AND id = ?",
            arrayOf(kind, eventId),
            null,
            null,
            null,
        ).use { cursor ->
            if (cursor.moveToFirst()) {
                Triple(cursor.getString(0), cursor.getInt(1), cursor.getLong(2))
            } else {
                null
            }
        }

@Synchronized
    fun pendingEvents(now: Long): List<StoredEventOperation> = readableDatabase.query(
        "events",
        arrayOf(
            "kind", "id", "started_at", "ended_at", "state", "trigger_score",
            "rules_version", "user_response", "sos_status", "features_json", "baseline_json",
            "attempts", "next_attempt_at",
        ),
        "sync_state IN (?, ?) AND next_attempt_at <= ?",
        arrayOf(SyncState.QUEUED.name, SyncState.FAILED.name, now.toString()),
        null,
        null,
        "started_at ASC",
    ).use { cursor ->
        val rows = mutableListOf<StoredEventOperation>()
        while (cursor.moveToNext()) {
            rows += StoredEventOperation(
                kind = cursor.getString(0),
                event = PendingEvent(
                    id = cursor.getString(1),
                    startedAtEpochMillis = cursor.getLong(2),
                    endedAtEpochMillis = cursor.getLong(3).takeIf { !cursor.isNull(3) },
                    state = MonitoringState.valueOf(cursor.getString(4)),
                    triggerScore = cursor.getDouble(5),
                    rulesVersion = cursor.getString(6),
                    userResponse = cursor.getString(7)?.let { UserResponse.valueOf(it) },
                    sosStatus = cursor.getString(8),
                    features = cursor.getString(9)?.let { runCatching { parseFeatures(JSONObject(it)) }.getOrNull() },
                    baseline = cursor.getString(10)?.let { runCatching { parseBaseline(JSONObject(it)) }.getOrNull() },
                    attempts = cursor.getInt(11),
                    nextAttemptAt = cursor.getLong(12),
                ),
            )
        }
        rows
    }

    /**
     * Checks if the telemetry window for a suspected event has been fully cloud-ACKed.
     * Returns true if:
     * 1. At least one telemetry record exists in the window [detectedAt - lookback, detectedAt]
     * 2. All telemetry records in that window have sync_state = CONFIRMED
     * 
     * Returns FALSE if:
     * - No telemetry records exist in the window
     * - Any telemetry record in the window is not CONFIRMED (QUEUED, SENT, FAILED)
     * 
     * Telemetry records strictly after T or strictly before T-60s do not affect eligibility.
     */
    @Synchronized
    fun isTelemetryWindowConfirmed(event: PendingEvent, lookbackMillis: Long = 60_000): Boolean {
        if (event.startedAtEpochMillis <= 0) return false
        val windowStart = event.startedAtEpochMillis - lookbackMillis
        val windowEnd = event.startedAtEpochMillis

        // Check if there are any telemetry records in the window
        val totalCursor = readableDatabase.rawQuery(
            """
            SELECT COUNT(*) FROM telemetry
            WHERE captured_at >= ? AND captured_at <= ?
            """,
            arrayOf(windowStart.toString(), windowEnd.toString())
        ).use { cursor ->
            cursor.moveToFirst()
            cursor.getInt(0)
        }
        if (totalCursor == 0) return false

        // Check if all telemetry records in the window are CONFIRMED
        val unconfirmedCursor = readableDatabase.rawQuery(
            """
            SELECT COUNT(*) FROM telemetry
            WHERE captured_at >= ? AND captured_at <= ?
              AND sync_state != ?
            """,
            arrayOf(windowStart.toString(), windowEnd.toString(), SyncState.CONFIRMED.name)
        ).use { cursor ->
            cursor.moveToFirst()
            cursor.getInt(0)
        }
        return unconfirmedCursor == 0
    }

    /**
     * Checks if a suspected event has received cloud ACK.
     */
    @Synchronized
    fun isSuspectedEventConfirmed(eventId: String): Boolean {
        val cursor = readableDatabase.query(
            "events",
            arrayOf("sync_state"),
            "kind = ? AND id = ?",
            arrayOf(EVENT_KIND_SUSPECTED, eventId),
            null, null, null, "1"
        ).use { cursor ->
            if (cursor.moveToFirst()) {
                cursor.getString(0)
            } else null
        }
        return cursor == SyncState.CONFIRMED.name
    }

    /**
     * Checks if a decision event has received cloud ACK.
     */
    @Synchronized
    fun isDecisionEventConfirmed(eventId: String): Boolean {
        val cursor = readableDatabase.query(
            "events",
            arrayOf("sync_state"),
            "kind = ? AND id = ?",
            arrayOf(EVENT_KIND_DECISION, eventId),
            null, null, null, "1"
        ).use { cursor ->
            if (cursor.moveToFirst()) {
                cursor.getString(0)
            } else null
        }
        return cursor == SyncState.CONFIRMED.name
    }

    @Synchronized
    fun markEventSent(kind: String, eventId: String, attempts: Int, nextAttemptAt: Long) {
        val values = ContentValues().apply {
            put("sync_state", SyncState.SENT.name)
            put("attempts", attempts)
            put("next_attempt_at", nextAttemptAt)
        }
        writableDatabase.update("events", values, "kind = ? AND id = ?", arrayOf(kind, eventId))
    }

    @Synchronized
    fun markEventConfirmed(kind: String, eventId: String) {
        val values = ContentValues().apply {
            put("sync_state", SyncState.CONFIRMED.name)
            put("remote_ack", 1)
        }
        writableDatabase.update("events", values, "kind = ? AND id = ?", arrayOf(kind, eventId))
    }

    @Synchronized
    fun markEventFailed(kind: String, eventId: String, attempts: Int, nextAttemptAt: Long) {
        val values = ContentValues().apply {
            put("sync_state", SyncState.FAILED.name)
            put("attempts", attempts)
            put("next_attempt_at", nextAttemptAt)
        }
        writableDatabase.update("events", values, "kind = ? AND id = ?", arrayOf(kind, eventId))
    }

    @Synchronized
    fun loadBaseline(): BaselineSnapshot = readableDatabase.query(
        "baseline",
        arrayOf("sample_count", "mean_hr", "m2_hr", "updated_at"),
        "name = ?",
        arrayOf(BASELINE_NAME),
        null,
        null,
        null,
    ).use { cursor ->
        if (!cursor.moveToFirst()) return@use BaselineSnapshot.empty()
        BaselineSnapshot(
            sampleCount = cursor.getLong(0),
            meanHeartRate = cursor.getDouble(1),
            heartRateM2 = cursor.getDouble(2),
            updatedAtEpochMillis = cursor.getLong(3),
        )
    }

    @Synchronized
    fun saveBaseline(baseline: BaselineSnapshot) {
        val values = ContentValues().apply {
            put("name", BASELINE_NAME)
            put("sample_count", baseline.sampleCount)
            put("mean_hr", baseline.meanHeartRate)
            put("m2_hr", baseline.heartRateM2)
            put("updated_at", baseline.updatedAtEpochMillis)
        }
        writableDatabase.insertWithOnConflict(
            "baseline",
            null,
            values,
            SQLiteDatabase.CONFLICT_REPLACE,
        )
    }

    @Synchronized
    fun setting(key: String): String? = readableDatabase.query(
        "settings",
        arrayOf("value"),
        "key = ?",
        arrayOf(key),
        null,
        null,
        null,
    ).use { cursor -> if (cursor.moveToFirst()) cursor.getString(0) else null }

    @Synchronized
    fun saveSetting(key: String, value: String) {
        val values = ContentValues().apply {
            put("key", key)
            put("value", value)
        }
        writableDatabase.insertWithOnConflict(
            "settings",
            null,
            values,
            SQLiteDatabase.CONFLICT_REPLACE,
        )
    }

    @Synchronized
    fun deleteSetting(key: String) {
        writableDatabase.delete("settings", "key = ?", arrayOf(key))
    }

    @Synchronized
    fun savePendingMobilePairing(nonce: String, sourceNodeId: String, expiresAtMillis: Long) {
        saveSetting(PAIRING_PENDING_NONCE_KEY, nonce)
        saveSetting(PAIRING_PENDING_SOURCE_NODE_KEY, sourceNodeId)
        saveSetting(PAIRING_PENDING_EXPIRES_AT_KEY, expiresAtMillis.toString())
    }

    @Synchronized
    fun pendingMobilePairing(): PendingMobilePairing? {
        val nonce = setting(PAIRING_PENDING_NONCE_KEY)?.takeIf(::isValidInstallationId) ?: return null
        val sourceNodeId = setting(PAIRING_PENDING_SOURCE_NODE_KEY)?.takeIf(String::isNotBlank) ?: return null
        val expiresAt = setting(PAIRING_PENDING_EXPIRES_AT_KEY)?.toLongOrNull() ?: return null
        return PendingMobilePairing(nonce, sourceNodeId, expiresAt)
    }

    @Synchronized
    fun clearPendingMobilePairing() {
        deleteSetting(PAIRING_PENDING_NONCE_KEY)
        deleteSetting(PAIRING_PENDING_SOURCE_NODE_KEY)
        deleteSetting(PAIRING_PENDING_EXPIRES_AT_KEY)
    }

    @Synchronized
    fun trustedMobileNodeId(): String? = setting(TRUSTED_MOBILE_NODE_ID_KEY)?.takeIf(String::isNotBlank)

    @Synchronized
    fun saveTrustedMobileNodeId(sourceNodeId: String, establishedAtMillis: Long = System.currentTimeMillis()) {
        require(sourceNodeId.isNotBlank()) { "Trusted mobile node must not be blank" }
        saveSetting(TRUSTED_MOBILE_NODE_ID_KEY, sourceNodeId)
        saveSetting(TRUSTED_MOBILE_NODE_ESTABLISHED_AT_KEY, establishedAtMillis.toString())
    }

    @Synchronized
    fun trustedMobileNodeEstablishedAtMillis(): Long? = setting(TRUSTED_MOBILE_NODE_ESTABLISHED_AT_KEY)?.toLongOrNull()

    @Synchronized
    fun clearTrustedMobileNodeId() {
        deleteSetting(TRUSTED_MOBILE_NODE_ID_KEY)
        deleteSetting(TRUSTED_MOBILE_NODE_ESTABLISHED_AT_KEY)
    }

    @Synchronized
    fun clearPairingAuthorization() {
        clearTrustedMobileNodeId()
        clearPendingMobilePairing()
    }

    @Synchronized
    fun isMonitoringEnabled(): Boolean = setting(MONITORING_ENABLED_KEY)?.toBooleanStrictOrNull() ?: false

    /** Durable trust is the authorization for automatic monitoring. */
    @Synchronized
    fun shouldAutoMonitor(): Boolean = !trustedMobileNodeId().isNullOrBlank() && isMonitoringEnabled()

    @Synchronized
    fun saveMonitoringEnabled(enabled: Boolean) {
        saveSetting(MONITORING_ENABLED_KEY, enabled.toString())
    }

    @Synchronized
    fun getOrCreateWearableInstallationId(): String {
        val existing = setting(WEARABLE_INSTALLATION_ID_KEY)
            ?.trim()
            ?.takeIf(::isValidInstallationId)
        if (existing != null) return existing

        val generated = UUID.randomUUID().toString()
        saveSetting(WEARABLE_INSTALLATION_ID_KEY, generated)
        return generated
    }

    private fun trimTelemetry() {
        writableDatabase.delete(
            "telemetry",
            "sync_state = ? AND captured_at < ?",
            arrayOf(SyncState.CONFIRMED.name, (System.currentTimeMillis() - SEVEN_DAYS_MILLIS).toString()),
        )
        writableDatabase.execSQL(
            """
            DELETE FROM telemetry
            WHERE id IN (
                SELECT id FROM telemetry
                WHERE sync_state = ?
                ORDER BY captured_at ASC
                LIMIT MAX(0, (SELECT COUNT(*) FROM telemetry) - $MAX_ROWS)
            )
            """.trimIndent(),
            arrayOf(SyncState.CONFIRMED.name),
        )
    }

    companion object {
        private const val DATABASE_NAME = "anxietywatch-wear.db"
        private const val WEARABLE_INSTALLATION_ID_KEY = "wearable_installation_id"
        private const val PAIRING_PENDING_NONCE_KEY = "pairing_pending_nonce"
        private const val PAIRING_PENDING_SOURCE_NODE_KEY = "pairing_pending_source_node_id"
        private const val PAIRING_PENDING_EXPIRES_AT_KEY = "pairing_pending_expires_at"
        private const val TRUSTED_MOBILE_NODE_ID_KEY = "trusted_mobile_node_id"
        private const val TRUSTED_MOBILE_NODE_ESTABLISHED_AT_KEY = "trusted_mobile_node_established_at"
        const val MONITORING_ENABLED_KEY = "monitoring_enabled"
        const val EVENT_KIND_SOS = "sos"
        const val EVENT_KIND_SOS_CANCEL = "sos-cancel"
        const val EVENT_KIND_SUSPECTED = "suspected"
        const val EVENT_KIND_DECISION = "decision"
        private const val DATABASE_VERSION = 5
        private const val BASELINE_NAME = "heart-rate-v1"
        private const val MAX_ROWS = 10_000
        private const val SEVEN_DAYS_MILLIS = 7L * 24 * 60 * 60 * 1000

        fun isValidInstallationId(value: String): Boolean =
            runCatching { UUID.fromString(value) }.getOrNull()?.let { it != UUID(0L, 0L) } == true
    }
}

private fun JSONObject.optDoubleNullable(name: String): Double? =
    if (isNull(name)) null else optDouble(name).takeIf { !it.isNaN() }

private fun featuresJson(features: DerivedFeatures): JSONObject = JSONObject()
    .put("heartRateMean", features.heartRateMean ?: JSONObject.NULL)
    .put("heartRateMax", features.heartRateMax ?: JSONObject.NULL)
    .put("heartRateSlopeBpmPerMinute", features.heartRateSlopeBpmPerMinute ?: JSONObject.NULL)
    .put("heartRateDeltaFromBaseline", features.heartRateDeltaFromBaseline ?: JSONObject.NULL)
    .put("rmssdMillis", features.rmssdMillis ?: JSONObject.NULL)
    .put("sdnnMillis", features.sdnnMillis ?: JSONObject.NULL)
    .put("movementMagnitudeMean", features.movementMagnitudeMean ?: JSONObject.NULL)
    .put("movementVariance", features.movementVariance ?: JSONObject.NULL)
    .put("validSampleRatio", features.validSampleRatio)
    .put("lastSampleAgeSeconds", features.lastSampleAgeSeconds)
    .put("sampleCount", features.sampleCount)

private fun parseFeatures(json: JSONObject): DerivedFeatures = DerivedFeatures(
    heartRateMean = json.optDoubleNullable("heartRateMean"),
    heartRateMax = json.optDoubleNullable("heartRateMax"),
    heartRateSlopeBpmPerMinute = json.optDoubleNullable("heartRateSlopeBpmPerMinute"),
    heartRateDeltaFromBaseline = json.optDoubleNullable("heartRateDeltaFromBaseline"),
    rmssdMillis = json.optDoubleNullable("rmssdMillis"),
    sdnnMillis = json.optDoubleNullable("sdnnMillis"),
    movementMagnitudeMean = json.optDoubleNullable("movementMagnitudeMean"),
    movementVariance = json.optDoubleNullable("movementVariance"),
    validSampleRatio = json.optDouble("validSampleRatio", 0.0),
    lastSampleAgeSeconds = json.optLong("lastSampleAgeSeconds", 0L),
    sampleCount = json.optInt("sampleCount", 0),
)

private fun baselineJson(baseline: BaselineSnapshot): JSONObject = JSONObject()
    .put("sampleCount", baseline.sampleCount)
    .put("meanHeartRate", baseline.meanHeartRate)
    .put("heartRateM2", baseline.heartRateM2)
    .put("updatedAtEpochMillis", baseline.updatedAtEpochMillis)

private fun parseBaseline(json: JSONObject): BaselineSnapshot = BaselineSnapshot(
    sampleCount = json.optLong("sampleCount", 0L),
    meanHeartRate = json.optDouble("meanHeartRate", 0.0),
    heartRateM2 = json.optDouble("heartRateM2", 0.0),
    updatedAtEpochMillis = json.optLong("updatedAtEpochMillis", 0L),
)

private fun SensorReading.typeName(): String = when (this) {
    is SensorReading.HeartRate -> "heart_rate"
    is SensorReading.Motion -> "motion"
    is SensorReading.Steps -> "steps"
    is SensorReading.SkinTemperature -> "skin_temperature"
    is SensorReading.Availability -> "availability"
}

private fun SensorReading.toJson(): JSONObject = when (this) {
    is SensorReading.HeartRate -> JSONObject()
        .put("bpm", bpm)
        .put("ibiMillis", ibiMillis?.let { JSONArray(it) } ?: JSONObject.NULL)
        .put("signalQuality", signalQuality)
        .put("source", source)
    is SensorReading.Motion -> JSONObject()
        .put("magnitudeG", magnitudeG)
        .put("variance", variance)
        .put("source", source)
    is SensorReading.Steps -> JSONObject()
        .put("dailyTotal", dailyTotal)
        .put("source", source)
    is SensorReading.SkinTemperature -> JSONObject()
        .put("celsius", celsius)
        .put("source", source)
    is SensorReading.Availability -> JSONObject()
        .put("sensor", kind.name)
        .put("status", status.name)
        .put("reason", reason)
        .put("source", source)
}
