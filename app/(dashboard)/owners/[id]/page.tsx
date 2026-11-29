import Link from 'next/link';
import { getOwnerById } from '@/app/actions/owners';
import { OwnerDetailView } from '@/components/owner-detail-view';

interface OwnerDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function OwnerDetailPage({ params }: OwnerDetailPageProps) {
  const { id } = await params;
  const result = await getOwnerById(id);

  if (!result) {
    return (
      <p className="text-muted-foreground">
        Owner not found. <Link href="/owners" className="underline">View owners</Link>
      </p>
    );
  }

  return (
    <OwnerDetailView
      initialOwner={result.owner}
      properties={result.properties}
    />
  );
}

