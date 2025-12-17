import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'
import { ReactNode } from 'react'

interface Column<T> {
  header: string
  accessor: (item: T) => ReactNode
  className?: string
  width?: string // e.g., "20%", "150px", "auto"
}

interface DataTableProps<T> {
  title?: string
  data: T[]
  columns: Column<T>[]
  emptyState?: ReactNode
  mobileCard?: (item: T) => ReactNode
  footer?: ReactNode
  actions?: ReactNode
  keyExtractor: (item: T) => string
}

export function DataTable<T>({
  title,
  data,
  columns,
  emptyState,
  mobileCard,
  footer,
  actions,
  keyExtractor,
}: DataTableProps<T>) {
  return (
    <Card>
      {(title || actions) && (
        <CardHeader className="flex flex-row items-center justify-between">
          {title && <CardTitle>{title}</CardTitle>}
          {actions}
        </CardHeader>
      )}
      <CardContent className="p-0">
        {data.length === 0 ? (
          <div className="py-16 px-4">{emptyState}</div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <Table className="table-fixed w-full">
                <TableHeader>
                  <TableRow>
                    {columns.map((column, index) => (
                      <TableHead 
                        key={index} 
                        className={cn("px-6 py-4", column.className)}
                        style={column.width ? { width: column.width } : undefined}
                      >
                        {column.header}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.map((item) => (
                    <TableRow key={keyExtractor(item)}>
                      {columns.map((column, index) => (
                        <TableCell 
                          key={index} 
                          className={cn("px-6 py-4 overflow-hidden", column.className)}
                          style={column.width ? { width: column.width } : undefined}
                        >
                          {column.accessor(item)}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* Mobile Cards */}
            {mobileCard && (
              <div className="md:hidden divide-y divide-border">
                {data.map((item) => (
                  <div key={keyExtractor(item)} className="p-6">
                    {mobileCard(item)}
                  </div>
                ))}
              </div>
            )}

            {/* Footer (e.g., totals) */}
            {footer && (
              <div className="border-t border-border px-6 py-4 bg-muted/30">
                {footer}
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}

