import type { Session } from '../../types';

const SummaryCards = (props: { sessions: Session[]; level: number }) => {
  const highest = () => props.sessions.reduce((max, s) => Math.max(max, s.nBackLevel), 0);
  const average = () =>
    props.sessions.reduce((sum, s) => sum + s.totalScore, 0) / props.sessions.length;

  return (
    <dl class="summary">
      <div><dt>Current level</dt><dd>{props.level}-back</dd></div>
      <div><dt>Highest played</dt><dd>{highest()}-back</dd></div>
      <div><dt>Sessions</dt><dd>{props.sessions.length.toLocaleString()}</dd></div>
      <div><dt>Average score</dt><dd>{Math.round(average())}%</dd></div>
    </dl>
  );
};

export default SummaryCards;
