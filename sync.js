/* Synchronize locally recorded workouts when the user is online. */
(function (root) {
  "use strict";
  let running = null;
  async function enqueue(userId, workout, exercises) {
    const localId = crypto.randomUUID();
    const entry = { localId, userId, workout, exercises, date: new Date().toISOString() };
    await root.GymOffline.enqueue(entry);
    return entry;
  }
  async function flush(client, userId) {
    if (!userId || !navigator.onLine) return;
    if (running) return running;
    running = (async () => {
      for (const entry of await root.GymOffline.pending(userId)) {
        const { data: { user }, error: authError } = await client.auth.getUser();
        if (authError || user?.id !== userId) throw authError || new Error("Sessão indisponível");
        // Use the local UUID as the record ID so retries can reuse it.
        const { error } = await client.from("user_workouts").upsert({
          id: entry.localId, user_id: userId, workout_id: entry.workout.id,
          name: entry.workout.name, completed: true, date: entry.date
        }, { onConflict: "id" });
        if (error) throw error;
        const rows = entry.exercises.map((item, index) => ({
          id: crypto.randomUUID(), user_workout_id: entry.localId,
          exercise_id: item.exercise_id, sets_done: item.sets_done || 0,
          reps_done: item.reps, weight_done: item.weight_done || null,
          completed: !!item.completed
        }));
        // Persist row IDs before upload to make retries idempotent.
        if (!entry.rows) {
          entry.rows = rows;
          await root.GymOffline.enqueue(entry);
        }
        if (entry.rows.length) {
          const { error: rowsError } = await client.from("user_workout_exercises")
            .upsert(entry.rows, { onConflict: "id" });
          if (rowsError) throw rowsError;
        }
        await root.GymOffline.removePending(entry.localId);
      }
    })();
    try { return await running; } finally { running = null; }
  }

  let draftRun = null;
  async function flushDrafts(client, userId) {
    if (!userId || !navigator.onLine) return;
    if (draftRun) return draftRun;
    draftRun = (async () => {
      for (const draft of await root.GymOffline.drafts()) {
        if (draft.type !== 'new_workout' || draft.userId !== userId) continue;
        // Persist row IDs before the first upload so retries reuse them.
        if (!draft.rows) {
          draft.rows = draft.exercises.map((item, i) => ({
            id: crypto.randomUUID(), workout_id: draft.localId,
            exercise_id: item.exercise_id, sets: item.sets,
            reps: String(item.reps), rest_seconds: item.rest_seconds, order_index: i + 1
          }));
          await root.GymOffline.enqueueDraft(draft);
        }
        const { error } = await client.from("workouts").upsert({
          id: draft.localId, name: draft.workout.name, level: draft.workout.level
        }, { onConflict: "id" });
        if (error) throw error;
        if (draft.rows.length) {
          const { error: rowsError } = await client.from("workout_exercises")
            .upsert(draft.rows, { onConflict: "id" });
          if (rowsError) throw rowsError;
        }
        await root.GymOffline.removeDraft(draft.localId);
      }
    })();
    try { return await draftRun; } finally { draftRun = null; }
  }
  root.GymSync = { enqueue, flush, flushDrafts };
})(window);
