import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Typography,
  Box,
  type SxProps,
  type Theme,
} from '@mui/material';
import type { ReactNode } from 'react';

export interface SicsDataTableColumn<T = unknown> {
  /** Unique key for the column */
  key: string;
  /** Header label */
  label: string;
  /** Render function for cell content */
  render: (row: T, index: number) => ReactNode;
  /** Alignment */
  align?: 'left' | 'center' | 'right';
  /** Whether the cell content should nowrap */
  nowrap?: boolean;
}

interface SicsDataTableProps<T = Record<string, unknown>> {
  columns: SicsDataTableColumn<T>[];
  data: T[];
  /** Unique key extractor for rows */
  getRowKey: (row: T, index: number) => string | number;
  /** Show hover state on rows */
  hover?: boolean;
  /** Empty state message */
  emptyMessage?: string;
  sx?: SxProps<Theme>;
}

export function SicsDataTable<T>({
  columns,
  data,
  getRowKey,
  hover = true,
  emptyMessage = 'No data available',
  sx,
}: SicsDataTableProps<T>) {
  return (
    <Paper sx={{ borderRadius: 2, overflow: 'hidden', ...sx } as SxProps<Theme>}>
      <TableContainer>
        <Table>
          <TableHead>
            <TableRow>
              {columns.map((col) => (
                <TableCell
                  key={col.key}
                  align={col.align}
                  sx={col.nowrap ? { whiteSpace: 'nowrap' } : undefined}
                >
                  {col.label}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {data.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns.length} align="center">
                  <Box sx={{ py: 6, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
                    <Typography variant="body2" color="text.secondary">
                      {emptyMessage}
                    </Typography>
                  </Box>
                </TableCell>
              </TableRow>
            ) : (
              data.map((row, index) => (
                <TableRow key={getRowKey(row, index)} hover={hover}>
                  {columns.map((col) => (
                    <TableCell
                      key={col.key}
                      align={col.align}
                      sx={col.nowrap ? { whiteSpace: 'nowrap' } : undefined}
                    >
                      {col.render(row, index)}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Paper>
  );
}

export default SicsDataTable;
