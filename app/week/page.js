import WeekView from '../../components/WeekView';
import { raceCardFacts } from '../../lib/share-card.mjs';

// The preview text follows the season, so it is rebuilt along with the preview image.
export const revalidate = 300;

export function generateMetadata() {
  const race = raceCardFacts();
  return {
    title: 'This Week',
    openGraph: race ? { title: race.title, description: race.line } : { title: 'This week’s parlay', description: 'Every leg, live during games' },
  };
}

export default function WeekPage() {
  return <WeekView />;
}
