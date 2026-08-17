"use client";

import { useTable, type ColumnDef, type RowData } from "@tanstack/react-table";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { features, type DataTableFeatures } from "./data-table-features";
import { Fragment, useMemo } from "react";

interface DataTableProps<TData extends RowData> {
  columns: ColumnDef<DataTableFeatures, TData>[];
  data: TData[];
  meta: any;
  handleRowClicked: (r: any) => void;
}

export function DataTable<TData extends RowData>({
  columns,
  data,
  meta,
  handleRowClicked,
}: DataTableProps<TData>) {
  const table = useTable({
    features,
    data,
    columns,
    meta,
  });
  return (
    <div className="overflow-hidden rounded-md border">
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id}>
              {headerGroup.headers.map((header) => {
                return (
                  <TableHead
                    key={header.id}
                    colSpan={header.colSpan}
                    className="h-8 border-b border-r text-center font-bold last:border-r-0"
                  >
                    {header.isPlaceholder ? null : (
                      <table.FlexRender header={header} />
                    )}
                  </TableHead>
                );
              })}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows?.length ? (
            table.getRowModel().rows.map((row, index) => {
              const isCenter =
                Math.floor(table.getRowModel().rows?.length / 2) === index;
              if (isCenter) {
                const data = row.original as { strike: number };
                return (
                  <Fragment key={row.id}>
                    {meta.spot > data.strike && (
                      <TableRow
                        key="spot"
                        onClick={(e) => handleRowClicked(row.original)}
                      >
                        <TableCell className="text-center p-1" colSpan={11}>
                          <span className="px-2">
                            F(ch) : {meta.fp} ({meta.fpch})
                          </span>
                          <span className="border-l-2 border-x-white px-2">
                            Spot(ch) : {meta.spot} ({meta.spch})
                          </span>
                        </TableCell>
                      </TableRow>
                    )}
                    <TableRow
                      key={row.id}
                      data-state={row.getIsSelected() && "selected"}
                      onClick={(e) => handleRowClicked(row.original)}
                      // className={isCenter ? "ring ring-red-500" : ""}
                    >
                      {row.getVisibleCells().map((cell) => (
                        <TableCell
                          className="p-0 border-r last:border-r-0"
                          key={cell.id}
                        >
                          <table.FlexRender cell={cell} />
                        </TableCell>
                      ))}
                    </TableRow>
                    {meta.spot < data.strike && (
                      <TableRow
                        key="spot"
                        onClick={(e) => handleRowClicked(row.original)}
                      >
                        <TableCell className="text-center p-1" colSpan={11}>
                          <span className="px-2">
                            F(ch) : {meta.fp} ({meta.fpch})
                          </span>
                          <span className="border-l-2 border-x-white px-2">
                            Spot(ch) : {meta.spot} ({meta.spch})
                          </span>
                        </TableCell>
                      </TableRow>
                    )}
                  </Fragment>
                );
              }
              return (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && "selected"}
                  onClick={(e) => handleRowClicked(row.original)}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell
                      className="p-0 border-r last:border-r-0"
                      key={cell.id}
                    >
                      <table.FlexRender cell={cell} />
                    </TableCell>
                  ))}
                </TableRow>
              );
            })
          ) : (
            <TableRow>
              <TableCell colSpan={columns.length} className="h-24 text-center">
                No results.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
