import Link from 'next/link';
import { getOwnerById } from '@/app/actions/owners';
import { OwnerDetailView } from '@/components/owner-detail-view';
import { Button } from '@/components/ui/button';
import { ArrowLeft, UserCheck } from 'lucide-react';

interface OwnerDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function OwnerDetailPage({ params }: OwnerDetailPageProps) {
  const { id } = await params;
  const result = await getOwnerById(id);

  if (!result) {
    return (
      <div className="max-w-2xl mx-auto py-16 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
          <UserCheck className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
          Owner Not Found
        </h2>
        <p className="text-sm text-slate-500 max-w-sm mx-auto">
          The requested owner record does not exist, has been deleted, or you do not have permission to view it.
        </p>
        <div className="pt-2">
          <Link href="/owners">
            <Button variant="outline" className="gap-2">
              <ArrowLeft className="w-4 h-4" />
              Back to Owners
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <OwnerDetailView
      initialOwner={result.owner}
      properties={result.properties}
    />
  );
}

