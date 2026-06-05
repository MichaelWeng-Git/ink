"use client";

import Link from "next/link";
import { useState } from "react";
import { readers } from "@/lib/readers";
import { scenarios } from "@/lib/scenarios";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/Tabs";
import { Badge } from "@/components/ui/Badge";

export default function ReadIndex() {
  const [tab, setTab] = useState("passages");

  return (
    <div>
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="mb-6">
          <TabsTrigger value="passages">Passages</TabsTrigger>
          <TabsTrigger value="dialogues">Dialogues</TabsTrigger>
        </TabsList>

        <TabsContent value="passages">
          <ol className="space-y-3 stagger">
            {readers.map((r, i) => (
              <li
                key={r.id}
                style={{ ["--i" as never]: i } as React.CSSProperties}
                className="fade-up"
              >
                <Link
                  href={`/read/${r.id}`}
                  className="group flex items-center justify-between rounded-2xl border border-border bg-surface p-5 hover:border-foreground/30 hover:bg-muted/40 transition-colors gap-3"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <span className="font-mono text-xs text-muted-foreground w-6 tabular-nums shrink-0">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <h3 className="text-base font-bold tracking-tight">
                          {r.title}
                        </h3>
                        <span className="font-hanzi text-sm text-muted-foreground">
                          {r.chineseTitle}
                        </span>
                        <Badge variant="apricot">HSK {r.hsk}</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">{r.blurb}</p>
                    </div>
                  </div>
                  <span className="text-xs text-muted-foreground tabular-nums shrink-0">
                    {r.minutes} min
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </TabsContent>

        <TabsContent value="dialogues">
          <ol className="space-y-3 stagger">
            {scenarios.map((s, i) => (
              <li
                key={s.id}
                style={{ ["--i" as never]: i } as React.CSSProperties}
                className="fade-up"
              >
                <Link
                  href={`/scenarios/${s.id}`}
                  className="group flex items-center justify-between rounded-2xl border border-border bg-surface p-5 hover:border-foreground/30 hover:bg-muted/40 transition-colors gap-3"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <span className="font-mono text-xs text-muted-foreground w-6 tabular-nums shrink-0">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <h3 className="text-base font-bold tracking-tight">
                          {s.title}
                        </h3>
                        <span className="font-hanzi text-sm text-muted-foreground">
                          {s.chineseTitle}
                        </span>
                        <Badge variant="apricot">HSK {s.hsk}</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {s.setting}
                      </p>
                    </div>
                  </div>
                  <span className="text-muted-foreground/60 group-hover:text-foreground group-hover:translate-x-1 transition-all shrink-0">
                    →
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </TabsContent>
      </Tabs>
    </div>
  );
}
