import { notFound } from 'next/navigation';
import Home from '../../page';
import { decodeShareCode } from '../../utils/shareLink';

export default async function SharedLink({ params }: { params: Promise<{ share: string }> }) {
  const { share } = await params;
  if (!decodeShareCode(share)) notFound();

  return <Home />;
}
