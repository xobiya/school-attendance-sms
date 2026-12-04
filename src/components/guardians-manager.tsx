"use client";

import * as React from "react";
import {
  Users,
  Search,
  ShieldCheck,
  Smartphone,
  Eye,
  EyeOff,
  Copy,
  Check,
  Radio,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/context";
import type { GuardianDetail } from "@/lib/services/guardians.service";

interface GuardiansManagerProps {
  guardians: GuardianDetail[];
  totalGuardians: number;
  ethioCount: number;
  safaricomCount: number;
  isAdmin: boolean;
}

export function GuardiansManager({
  guardians,
  totalGuardians,
  ethioCount,
  safaricomCount,
  isAdmin,
}: GuardiansManagerProps) {
  const { locale } = useI18n();
  const [search, setSearch] = React.useState("");
  const [carrierFilter, setCarrierFilter] = React.useState<string>("ALL");
  const [revealedPhones, setRevealedPhones] = React.useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  const toggleReveal = (id: string) => {
    setRevealedPhones((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const copyPhone = (id: string, phone: string) => {
    navigator.clipboard.writeText(phone);
    setCopiedId(id);
    toast.success("Guardian phone copied to clipboard");
    setTimeout(() => setCopiedId(null), 2000);
  };

  const maskPhone = (phone: string, isRevealed: boolean) => {
    if (isRevealed && isAdmin) return phone;
    if (phone.includes("*") || phone.length <= 6) return phone;
    return `${phone.slice(0, 4)} •••• ${phone.slice(-3)}`;
  };

  const filteredGuardians = React.useMemo(() => {
    return guardians.filter((g) => {
      if (carrierFilter !== "ALL" && g.carrier !== carrierFilter) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase().trim();
      return (
        g.name.toLowerCase().includes(q) ||
        g.phone.includes(q) ||
        g.studentName.toLowerCase().includes(q) ||
        g.studentAdmissionNo.toLowerCase().includes(q) ||
        g.className.toLowerCase().includes(q)
      );
    });
  }, [guardians, search, carrierFilter]);

  const columns: DataTableColumn<GuardianDetail>[] = [
    {
      key: "name",
      header: "Guardian",
      sortable: true,
      sortValue: (g) => g.name,
      cell: (g) => <span className="font-semibold text-foreground text-sm">{g.name}</span>,
    },
    {
      key: "student",
      header: "Student & Class",
      sortable: true,
      sortValue: (g) => g.studentName,
      cell: (g) => (
        <div className="space-y-0.5">
          <p className="font-medium text-foreground text-sm">{g.studentName}</p>
          <p className="text-xs text-muted-foreground">
            {g.className} • <span className="font-mono">{g.studentAdmissionNo}</span>
          </p>
        </div>
      ),
    },
    {
      key: "phone",
      header: "Phone Number",
      sortable: true,
      sortValue: (g) => g.phone,
      cell: (g) => {
        const revealed = Boolean(revealedPhones[g.id]);
        return (
          <div className="flex items-center gap-2 font-mono text-xs text-foreground">
            <Smartphone className="size-3.5 text-muted-foreground shrink-0" />
            <span>{maskPhone(g.phone, revealed)}</span>
            {isAdmin && (
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => toggleReveal(g.id)}
                  aria-label={revealed ? "Hide phone number" : "Reveal phone number"}
                  className="p-1 text-muted-foreground hover:text-foreground rounded"
                >
                  {revealed ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => copyPhone(g.id, g.phone)}
                  aria-label="Copy phone number"
                  className="p-1 text-muted-foreground hover:text-foreground rounded"
                >
                  {copiedId === g.id ? (
                    <Check className="size-3.5 text-status-present" />
                  ) : (
                    <Copy className="size-3.5" />
                  )}
                </button>
              </div>
            )}
          </div>
        );
      },
    },
    {
      key: "carrier",
      header: "Carrier",
      sortable: true,
      sortValue: (g) => g.carrier,
      cell: (g) => (
        <Badge
          variant="outline"
          className={
            g.carrier === "Ethio Telecom"
              ? "bg-status-present-bg text-status-present border-status-present-border text-xs"
              : "bg-status-info-bg text-status-info border-status-info-border text-xs"
          }
        >
          {g.carrier}
        </Badge>
      ),
    },
  ];

  return (
    <div className="space-y-5 pb-12">
      <PageHeader
        title={locale === "am" ? "የወላጆችና አሳዳጊዎች ማውጫ" : "Parents & Guardians"}
        description={
          locale === "am"
            ? "የወላጆች የስልክ ቁጥር፣ የኢትዮ ቴሌኮምና ሳፋሪኮም ኔትወርክ ሁኔታ።"
            : "Registered parent contacts, Ethiopian carrier pricing, and SMS alert eligibility."
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard
          label={locale === "am" ? "ጠቅላላ ወላጆች" : "Total Guardians"}
          value={totalGuardians}
          helper="Linked to active students"
          icon={<Users className="size-4" />}
        />
        <StatCard
          label={locale === "am" ? "ኢትዮ ቴሌኮም" : "Ethio Telecom"}
          value={ethioCount}
          helper="1 credit / SMS"
          icon={<Radio className="size-4" />}
          tone="present"
        />
        <StatCard
          label={locale === "am" ? "ሳፋሪኮም" : "Safaricom"}
          value={safaricomCount}
          helper="2 credits / SMS"
          icon={<Radio className="size-4" />}
          tone="info"
        />
        <StatCard
          label={locale === "am" ? "የተረጋገጡ" : "Verified"}
          value="100%"
          helper="Valid Ethiopian MSISDN"
          icon={<ShieldCheck className="size-4" />}
          tone="present"
        />
      </div>

      <div className="rounded-xl border border-border bg-card p-3.5 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="size-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              locale === "am"
                ? "በስም፣ ስልክ ወይም ተማሪ ፈልግ..."
                : "Search guardian, phone, or student..."
            }
            className="pl-9 min-h-11 sm:min-h-9 text-sm"
          />
        </div>

        <select
          aria-label="Filter by carrier"
          value={carrierFilter}
          onChange={(e) => setCarrierFilter(e.target.value)}
          className="min-h-11 sm:min-h-9 rounded-lg border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="ALL">All Carriers</option>
          <option value="Ethio Telecom">Ethio Telecom (1 credit)</option>
          <option value="Safaricom">Safaricom (2 credits)</option>
        </select>
      </div>

      <DataTable
        data={filteredGuardians}
        columns={columns}
        getRowKey={(g) => g.id}
        initialSortKey="name"
        emptyState={
          <EmptyState
            icon={<Users className="size-5" />}
            title="No guardians found"
            description="Adjust your search query or carrier filter."
            action={
              (search || carrierFilter !== "ALL") && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setSearch("");
                    setCarrierFilter("ALL");
                  }}
                  className="min-h-11 sm:min-h-9"
                >
                  Clear Filters
                </Button>
              )
            }
          />
        }
        renderMobileCard={(g) => {
          const revealed = Boolean(revealedPhones[g.id]);
          return (
            <div className="rounded-xl border border-border bg-card p-4 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate">{g.name}</p>
                  <p className="text-xs text-muted-foreground truncate">
                    {g.studentName} • {g.className}
                  </p>
                </div>
                <Badge variant="outline" className="text-xs shrink-0">
                  {g.carrier}
                </Badge>
              </div>
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-border text-xs font-mono">
                <span>{maskPhone(g.phone, revealed)}</span>
                {isAdmin && (
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => toggleReveal(g.id)}
                      aria-label={revealed ? "Hide phone" : "Reveal phone"}
                    >
                      {revealed ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => copyPhone(g.id, g.phone)}
                      aria-label="Copy phone"
                    >
                      {copiedId === g.id ? (
                        <Check className="size-4 text-status-present" />
                      ) : (
                        <Copy className="size-4" />
                      )}
                    </Button>
                  </div>
                )}
              </div>
            </div>
          );
        }}
      />
    </div>
  );
}
