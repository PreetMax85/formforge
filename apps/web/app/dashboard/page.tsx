'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQueryClient } from '@tanstack/react-query';
import { LogOut, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { trpc } from '~/trpc/client';
import { clearAccessToken } from '~/lib/auth';
import { BUTTON_PRIMARY, BUTTON_QUIET } from '~/components/builder/ui';
import FormCard, { type DashboardForm } from '~/components/dashboard/FormCard';
import LoadingScreen from '~/components/shared/LoadingScreen';

export default function DashboardPage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const meQuery = trpc.auth.me.useQuery(undefined, {
    retry: false,
    refetchOnWindowFocus: false,
  });

  // Always refetch on mount: the builder and settings pages change draft
  // titles and unpublished-changes flags, and the app-wide staleTime is Infinity.
  const myFormsQuery = trpc.forms.myForms.useQuery(undefined, {
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnMount: 'always',
  });

  useEffect(() => {
    if (meQuery.error) {
      clearAccessToken();
      router.push('/login');
    }
  }, [meQuery.error, router]);

  const createFormMutation = trpc.forms.create.useMutation({
    onSuccess: (res) => {
      toast.success('Form created');
      if (res.data?.id) {
        router.push(`/dashboard/forms/${res.data.id}/builder`);
      }
      myFormsQuery.refetch();
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to create form');
    },
  });

  const cloneFormMutation = trpc.forms.clone.useMutation({
    onSuccess: (res) => {
      toast.success(`Duplicated as '${res.data?.title}'`);
      myFormsQuery.refetch();
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to duplicate form');
    },
  });

  const logoutMutation = trpc.auth.logout.useMutation({
    onSuccess: () => {
      queryClient.clear();
      clearAccessToken();
      toast.success('Logged out');
      router.push('/login');
    },
    onError: (err) => {
      toast.error(err.message || 'Logout failed');
    },
  });

  const forms = (myFormsQuery.data?.data?.items ?? []) as unknown as DashboardForm[];

  if (meQuery.isLoading || myFormsQuery.isLoading) {
    return (
      <div className="min-h-dvh bg-[#101013]">
        <LoadingScreen variant="inline" message="Loading your forms…" />
      </div>
    );
  }

  const createForm = (
    <button type="button" disabled={createFormMutation.isPending} onClick={() => createFormMutation.mutate({ title: 'Untitled Form' })} className={BUTTON_PRIMARY}>
      <Plus size={16} aria-hidden="true" /> New form
    </button>
  );

  return (
    <div className="min-h-dvh bg-[#101013] text-[#ededf0]">
      <header className="flex h-13 items-center gap-2 border-b border-[#26262c] px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 text-sm font-semibold">
          <img src="/logo.svg" alt="" width={22} height={22} /> FormForge
        </Link>
        <span className="ml-auto hidden max-w-[32ch] truncate text-[13px] text-[#a9a9b4] sm:block">{meQuery.data?.data?.email}</span>
        <button type="button" onClick={() => logoutMutation.mutate()} disabled={logoutMutation.isPending} className={`${BUTTON_QUIET} ml-auto sm:ml-0`}>
          <LogOut size={14} aria-hidden="true" /> Log out
        </button>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-6 flex items-center justify-between gap-4">
          <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold">Your forms</h1>
          {forms.length > 0 && createForm}
        </div>

        {myFormsQuery.error ? (
          <p role="alert" className="text-sm text-[#ff9b9b]">Couldn’t load your forms: {myFormsQuery.error.message}</p>
        ) : forms.length > 0 ? (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {forms.map((form) => (
              <FormCard key={form.id} form={form} isCloning={cloneFormMutation.isPending} onClone={() => cloneFormMutation.mutate({ id: form.id })} />
            ))}
          </ul>
        ) : (
          <div className="flex flex-col items-center rounded-xl border border-dashed border-[#4a4a55] px-6 py-16 text-center">
            <h2 className="font-[family-name:var(--font-display)] text-lg font-semibold">Make your first form</h2>
            <p className="mb-5 mt-2 max-w-sm text-[13px] leading-6 text-[#a9a9b4]">Write your questions on the page, pick a theme, and share the link.</p>
            {createForm}
          </div>
        )}
      </main>
    </div>
  );
}
