import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Workout = { title: string; reason?: string };

async function loadWorkouts() {
  const response = await getJson<{ suggestions: Workout[] }>(
    `/api/workouts/suggestions/${encodeURIComponent('mona@example.com')}`,
  );
  return response.suggestions;
}

export default function Workouts() {
  return (
    <CapabilityCard
      title="Workout suggestions"
      description="Recommend workouts from activity patterns."
      emptyMessage="No workout suggestions available."
      load={loadWorkouts}
      renderItems={(suggestions) => (
        <ul className="list-group list-group-flush">
          {suggestions.map((workout) => (
            <li className="list-group-item" key={workout.title}>
              <strong>{workout.title}</strong>
              {workout.reason && <span> — {workout.reason}</span>}
            </li>
          ))}
        </ul>
      )}
    />
  );
}
