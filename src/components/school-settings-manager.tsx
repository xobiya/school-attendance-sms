"use client";

import * as React from "react";
import { School, Clock, Save } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/ui/page-header";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/context";

export function SchoolSettingsManager() {
  const { locale } = useI18n();

  const [schoolName, setSchoolName] = React.useState("Addis Ababa Academy");
  const [academicYear, setAcademicYear] = React.useState("2017 E.C. (2024/2025)");
  const [lateThreshold, setLateThreshold] = React.useState("15");
  const [submissionCutoff, setSubmissionCutoff] = React.useState("10:00 AM");

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    toast.success("School attendance policies and operational settings saved.");
  };

  return (
    <div className="space-y-5 max-w-4xl pb-12">
      <PageHeader
        title={locale === "am" ? "የትምህርት ቤት ቅንብሮች" : "School Settings"}
        description={
          locale === "am"
            ? "የትምህርት ዘመን፣ የስራ ቀናት፣ የማርፈድ ገደብና የመገኘት መቆጣጠሪያ ፖሊሲዎችን ያዋቅሩ።"
            : "Institutional parameters, academic calendar defaults, late arrival thresholds, and notification rules."
        }
      />

      <form onSubmit={handleSave} className="space-y-5">
        <Card className="border-border bg-card">
          <CardHeader className="pb-3 border-b border-border">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <School className="size-4 text-primary" />
              Institutional Identity
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 pt-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="school-name" className="text-xs font-semibold">
                  School Name
                </Label>
                <Input
                  id="school-name"
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  className="min-h-11 sm:min-h-9 text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="academic-year" className="text-xs font-semibold">
                  Active Academic Year
                </Label>
                <Input
                  id="academic-year"
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                  className="min-h-11 sm:min-h-9 text-sm"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardHeader className="pb-3 border-b border-border">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Clock className="size-4 text-primary" />
              Attendance Timing &amp; Thresholds
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 pt-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="late-threshold" className="text-xs font-semibold">
                  Late Arrival Threshold (Minutes)
                </Label>
                <Input
                  id="late-threshold"
                  type="number"
                  value={lateThreshold}
                  onChange={(e) => setLateThreshold(e.target.value)}
                  className="min-h-11 sm:min-h-9 text-sm"
                />
                <p className="text-xs text-muted-foreground">
                  Arrivals after this many minutes past bell are logged as Late.
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="submission-cutoff" className="text-xs font-semibold">
                  Teacher Submission Deadline
                </Label>
                <Input
                  id="submission-cutoff"
                  value={submissionCutoff}
                  onChange={(e) => setSubmissionCutoff(e.target.value)}
                  className="min-h-11 sm:min-h-9 text-sm"
                />
                <p className="text-xs text-muted-foreground">
                  Submissions missing after this time trigger Missing Attendance alerts.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" className="min-h-11 sm:min-h-9 gap-2 text-xs font-semibold">
            <Save className="size-4" />
            <span>Save School Policies</span>
          </Button>
        </div>
      </form>
    </div>
  );
}
