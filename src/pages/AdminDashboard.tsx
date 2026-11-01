import { useState } from 'react';
import { FailedNotificationsTable } from '../components/admin/FailedNotificationsTable';
import { DeadLetterEventsTable } from '../components/admin/DeadLetterEventsTable';
import { CreateDraftForm } from '../components/admin/CreateDraftForm';

type Tab = 'failed' | 'dlq' | 'create';

export function AdminDashboard() {
  const [tab, setTab] = useState<Tab>('failed');

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <h1 className="text-xl font-bold text-gray-900">Notification Admin</h1>
          <nav className="flex gap-1">
            {(
              [
                ['failed', 'Failed'],
                ['dlq', 'Dead Letter'],
                ['create', 'Create Draft'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setTab(key)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                  tab === key
                    ? 'bg-indigo-600 text-white'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {tab === 'failed' && <FailedNotificationsTable />}
        {tab === 'dlq' && <DeadLetterEventsTable />}
        {tab === 'create' && <CreateDraftForm />}
      </main>
    </div>
  );
}