import { getCompanyAccess } from '@/lib/auth'
import { getRetainerForCompany, getTasks } from '@/lib/airtable'
import { PageHeader } from '@/components/page-header'
import { DataTable } from '@/components/data-table'
import { StatusBadge } from '@/components/status-badge'
import { MarkdownRenderer } from '@/components/markdown-renderer'
import { CheckSquare } from 'lucide-react'
import { format } from 'date-fns'

export default async function TasksPage() {
  const { companyId, isSuperAdmin } = await getCompanyAccess()
  const viewingAllCompanies = isSuperAdmin && companyId === '*'

  const retainer = await getRetainerForCompany(companyId, viewingAllCompanies)

  if (!retainer) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <h2 className="text-2xl font-bold">No Active Retainer</h2>
        <p className="text-muted-foreground">
          {viewingAllCompanies
            ? 'No retainers found in the system.'
            : 'Your company does not have an active retainer at this time.'}
        </p>
      </div>
    )
  }

  const tasks = await getTasks(retainer.id, viewingAllCompanies)
  const completedTasks = tasks.filter((task) => task.status === 'Done').length

  return (
    <div>
      <PageHeader
        title="Tasks"
        description={
          viewingAllCompanies
            ? 'View all retainer tasks across all companies'
            : 'View all tasks linked to your retainer'
        }
      />

      <DataTable
        data={tasks}
        keyExtractor={(task) => task.id}
        columns={[
          {
            header: 'Task',
            accessor: (task) => (
              <div>
                <p className="font-medium break-words">{task.name}</p>
                {task.headline && (
                  <p className="text-sm text-muted-foreground break-words mt-1">
                    {task.headline}
                  </p>
                )}
              </div>
            ),
            width: '35%',
          },
          {
            header: 'Description',
            accessor: (task) => (
              <div className="text-sm text-muted-foreground">
                {task.description ? (
                  <MarkdownRenderer content={task.description} />
                ) : (
                  <span>No description</span>
                )}
              </div>
            ),
            width: '35%',
          },
          {
            header: 'Finished',
            accessor: (task) =>
              task.dateFinished
                ? format(new Date(task.dateFinished), 'MMM dd, yyyy')
                : 'Not finished',
            className: 'whitespace-nowrap',
            width: '160px',
          },
          {
            header: 'Status',
            accessor: (task) => <StatusBadge status={task.status} />,
            width: '140px',
          },
        ]}
        mobileCard={(task) => (
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-medium break-words">{task.name}</p>
                {task.headline && (
                  <p className="text-sm text-muted-foreground mt-1 break-words">
                    {task.headline}
                  </p>
                )}
              </div>
              <StatusBadge status={task.status} variant="sm" />
            </div>

            <p className="text-xs text-muted-foreground">
              {task.dateFinished
                ? `Finished ${format(new Date(task.dateFinished), 'MMM dd, yyyy')}`
                : 'Not finished'}
            </p>

            {task.description && (
              <MarkdownRenderer
                content={task.description}
                className="text-sm text-muted-foreground"
              />
            )}
          </div>
        )}
        emptyState={
          <div className="flex flex-col items-center justify-center gap-4">
            <CheckSquare className="h-12 w-12 text-muted-foreground" />
            <p className="text-muted-foreground text-center">No tasks yet</p>
          </div>
        }
        footer={
          <div className="flex items-center justify-between font-semibold">
            <span>Completed Tasks</span>
            <span className="font-mono text-lg">
              {completedTasks}/{tasks.length}
            </span>
          </div>
        }
      />
    </div>
  )
}
