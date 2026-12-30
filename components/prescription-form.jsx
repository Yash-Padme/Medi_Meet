"use client";

import { useEffect, useState } from "react";
import { format } from "date-fns";
import {
  FileText,
  Plus,
  Trash2,
  Send,
  Save,
  Download,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { toast } from "sonner";
import {
  getPrescriptionContext,
  saveAndSendPrescription,
} from "@/actions/prescription";

const EMPTY_MED = {
  name: "",
  purpose: "",
  dosage: "",
  route: "",
  frequency: "",
};

const ROUTE_OPTIONS = [
  "Oral",
  "Topical",
  "Intravenous (IV)",
  "Intramuscular (IM)",
  "Inhaled",
  "Sublingual",
  "Eye Drops",
  "Ear Drops",
  "Nasal Spray",
];

export function PrescriptionForm({
  appointmentId,
  compact = false,
  onSaved,
}) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [emailWarning, setEmailWarning] = useState(null);
  const [savedMeta, setSavedMeta] = useState(null);
  const [defaults, setDefaults] = useState(null);

  // Patient fields
  const [patientName, setPatientName] = useState("");
  const [patientAge, setPatientAge] = useState("");
  const [patientDob, setPatientDob] = useState("");
  const [patientGender, setPatientGender] = useState("");
  const [patientPhone, setPatientPhone] = useState("");
  const [patientAddress, setPatientAddress] = useState("");
  const [allergies, setAllergies] = useState("");
  const [healthCondition, setHealthCondition] = useState("");

  // Physician editable field
  const [physicianPhone, setPhysicianPhone] = useState("");

  // Medications + Notes
  const [medications, setMedications] = useState([{ ...EMPTY_MED }]);
  const [notes, setNotes] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setLoadError(null);
      try {
        const res = await getPrescriptionContext(appointmentId);
        if (!active) return;

        setDefaults(res.defaults);
        const rx = res.prescription;
        if (rx) {
          setSavedMeta({
            prescriptionNo: rx.prescriptionNo,
            issuedAt: rx.issuedAt,
            sentAt: rx.sentAt,
            sentToEmail: rx.sentToEmail,
          });
          setPatientName(rx.patientName || res.defaults.patientName);
          setPatientAge(rx.patientAge !== null && rx.patientAge !== undefined ? String(rx.patientAge) : "");
          setPatientDob(rx.patientDob || "");
          setPatientGender(rx.patientGender || "");
          setPatientPhone(rx.patientPhone || "");
          setPatientAddress(rx.patientAddress || "");
          setAllergies(rx.allergies || "");
          setHealthCondition(rx.healthCondition || res.defaults.healthCondition);
          setPhysicianPhone(rx.physicianPhone || "");
          setNotes(rx.notes || "");
          const existingMeds = Array.isArray(rx.medications) ? rx.medications : [];
          setMedications(
            existingMeds.length > 0
              ? existingMeds.map((m) => ({
                  name: m.name || "",
                  purpose: m.purpose || "",
                  dosage: m.dosage || "",
                  route: m.route || "",
                  frequency: m.frequency || "",
                }))
              : [{ ...EMPTY_MED }]
          );
        } else {
          setPatientName(res.defaults.patientName);
          setHealthCondition(res.defaults.healthCondition);
        }
      } catch (err) {
        if (active) setLoadError(err.message || "Failed to load prescription data");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [appointmentId]);

  const updateMedication = (index, field, value) => {
    setMedications((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row))
    );
  };

  const addMedication = () => {
    setMedications((prev) => [...prev, { ...EMPTY_MED }]);
  };

  const removeMedication = (index) => {
    setMedications((prev) =>
      prev.length <= 1 ? [{ ...EMPTY_MED }] : prev.filter((_, idx) => idx !== index)
    );
  };

  const handleSave = async (sendEmail) => {
    if (saving) return;

    const cleanedMeds = medications
      .map((m) => ({
        name: m.name.trim(),
        purpose: m.purpose.trim(),
        dosage: m.dosage.trim(),
        route: m.route.trim(),
        frequency: m.frequency.trim(),
      }))
      .filter((m) => m.name.length > 0);

    if (cleanedMeds.length === 0 && !notes.trim()) {
      toast.error("Add at least one medication or write prescription notes.");
      return;
    }

    const parsedAge =
      patientAge.trim() === "" ? null : Number.parseInt(patientAge.trim(), 10);
    if (parsedAge !== null && (Number.isNaN(parsedAge) || parsedAge < 0 || parsedAge > 130)) {
      toast.error("Please enter a valid patient age.");
      return;
    }

    setSaving(true);
    setEmailWarning(null);
    try {
      const result = await saveAndSendPrescription(
        {
          appointmentId,
          patientName: patientName.trim() || defaults?.patientName || "Patient",
          patientAge: parsedAge,
          patientDob: patientDob.trim(),
          patientGender: patientGender.trim(),
          patientPhone: patientPhone.trim(),
          patientAddress: patientAddress.trim(),
          allergies: allergies.trim(),
          healthCondition: healthCondition.trim(),
          medications: cleanedMeds,
          notes: notes.trim(),
          physicianPhone: physicianPhone.trim(),
        },
        { sendEmail }
      );

      const rx = result.prescription;
      setSavedMeta({
        prescriptionNo: rx.prescriptionNo,
        issuedAt: rx.issuedAt,
        sentAt: rx.sentAt,
        sentToEmail: rx.sentToEmail,
      });

      if (sendEmail) {
        if (result.emailSent) {
          toast.success(`Prescription PDF sent to ${rx.sentToEmail || defaults?.patientEmail}`);
        } else {
          setEmailWarning(result.emailError || "Could not send email right now.");
          toast.warning("Prescription saved, but email could not be sent.");
        }
      } else {
        toast.success("Prescription saved successfully.");
      }

      if (onSaved) onSaved(rx);
    } catch (err) {
      toast.error(err.message || "Failed to save prescription");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-8 gap-2 text-muted-foreground">
        <Loader2 className="h-6 w-6 animate-spin text-emerald-400" />
        <p className="text-sm">Loading prescription details...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>{loadError}</AlertDescription>
      </Alert>
    );
  }

  const gridCols = compact ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2";

  return (
    <div className="space-y-5">
      {/* Status Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-emerald-900/20">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-emerald-400" />
          <span className="text-sm font-medium text-foreground">
            {savedMeta ? `Rx #${savedMeta.prescriptionNo}` : "New Prescription"}
          </span>
        </div>
        {savedMeta?.sentAt ? (
          <Badge
            variant="outline"
            className="bg-emerald-900/20 border-emerald-900/30 text-emerald-400 text-xs"
          >
            <CheckCircle2 className="h-3 w-3 mr-1" />
            Sent {format(new Date(savedMeta.sentAt), "MMM d, h:mm a")}
          </Badge>
        ) : savedMeta ? (
          <Badge
            variant="outline"
            className="bg-amber-900/20 border-amber-900/30 text-amber-400 text-xs"
          >
            Draft saved
          </Badge>
        ) : null}
      </div>

      {emailWarning && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="text-xs">
            {emailWarning} You can still download the PDF using the button below.
          </AlertDescription>
        </Alert>
      )}

      {/* Auto-filled Physician Info */}
      <div className="space-y-2 rounded-md bg-muted/20 border border-emerald-900/20 p-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-emerald-400">
          Physician Information
        </p>
        <div className={`grid ${gridCols} gap-2 text-xs`}>
          <div>
            <span className="text-muted-foreground">Name: </span>
            <span className="font-medium text-foreground">
              Dr. {defaults?.physicianName || "Doctor"}
            </span>
          </div>
          <div>
            <span className="text-muted-foreground">Specialty: </span>
            <span className="font-medium text-foreground">
              {defaults?.physicianSpecialty || "—"}
            </span>
          </div>
          <div className={compact ? "" : "sm:col-span-2"}>
            <span className="text-muted-foreground">Email: </span>
            <span className="font-medium text-foreground">
              {defaults?.physicianEmail}
            </span>
          </div>
        </div>
        <div className="pt-1 space-y-1">
          <Label htmlFor="rx-physician-phone" className="text-xs">
            Physician Phone (optional)
          </Label>
          <Input
            id="rx-physician-phone"
            value={physicianPhone}
            onChange={(e) => setPhysicianPhone(e.target.value)}
            placeholder="+91 98765 43210"
            className="h-8 text-xs bg-background border-emerald-900/20"
          />
        </div>
      </div>

      {/* Patient Information */}
      <div className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-emerald-400">
          Patient Information
        </p>
        <div className={`grid ${gridCols} gap-3`}>
          <div className="space-y-1">
            <Label htmlFor="rx-patient-name" className="text-xs">
              Patient Name
            </Label>
            <Input
              id="rx-patient-name"
              value={patientName}
              onChange={(e) => setPatientName(e.target.value)}
              placeholder="Patient full name"
              className="h-8 text-xs bg-background border-emerald-900/20"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Registered Email (PDF recipient)</Label>
            <Input
              value={defaults?.patientEmail || ""}
              readOnly
              className="h-8 text-xs bg-muted/40 border-emerald-900/20 text-muted-foreground"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="rx-patient-age" className="text-xs">
              Age
            </Label>
            <Input
              id="rx-patient-age"
              type="number"
              min="0"
              max="130"
              value={patientAge}
              onChange={(e) => setPatientAge(e.target.value)}
              placeholder="e.g. 32"
              className="h-8 text-xs bg-background border-emerald-900/20"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="rx-patient-dob" className="text-xs">
              Date of Birth
            </Label>
            <Input
              id="rx-patient-dob"
              type="date"
              value={patientDob}
              onChange={(e) => setPatientDob(e.target.value)}
              className="h-8 text-xs bg-background border-emerald-900/20"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="rx-patient-gender" className="text-xs">
              Gender
            </Label>
            <Input
              id="rx-patient-gender"
              value={patientGender}
              onChange={(e) => setPatientGender(e.target.value)}
              placeholder="e.g. Female / Male / Other"
              className="h-8 text-xs bg-background border-emerald-900/20"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="rx-patient-phone" className="text-xs">
              Phone Number
            </Label>
            <Input
              id="rx-patient-phone"
              value={patientPhone}
              onChange={(e) => setPatientPhone(e.target.value)}
              placeholder="Patient phone number"
              className="h-8 text-xs bg-background border-emerald-900/20"
            />
          </div>
          <div className={`space-y-1 ${compact ? "" : "sm:col-span-2"}`}>
            <Label htmlFor="rx-patient-address" className="text-xs">
              Address
            </Label>
            <Input
              id="rx-patient-address"
              value={patientAddress}
              onChange={(e) => setPatientAddress(e.target.value)}
              placeholder="Street, City, State, ZIP"
              className="h-8 text-xs bg-background border-emerald-900/20"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="rx-allergies" className="text-xs">
              Allergies
            </Label>
            <Input
              id="rx-allergies"
              value={allergies}
              onChange={(e) => setAllergies(e.target.value)}
              placeholder="e.g. Penicillin / None"
              className="h-8 text-xs bg-background border-emerald-900/20"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="rx-condition" className="text-xs">
              Notable Health Condition
            </Label>
            <Input
              id="rx-condition"
              value={healthCondition}
              onChange={(e) => setHealthCondition(e.target.value)}
              placeholder="e.g. Migraine, fever"
              className="h-8 text-xs bg-background border-emerald-900/20"
            />
          </div>
        </div>
      </div>

      {/* Prescribed Medications */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-400">
            Prescribed Medications
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addMedication}
            className="h-7 text-xs border-emerald-900/30"
          >
            <Plus className="h-3.5 w-3.5 mr-1" />
            Add Medicine
          </Button>
        </div>

        <datalist id="rx-route-options">
          {ROUTE_OPTIONS.map((opt) => (
            <option key={opt} value={opt} />
          ))}
        </datalist>

        <div className="space-y-2.5">
          {medications.map((med, idx) => (
            <div
              key={idx}
              className="rounded-md border border-emerald-900/20 bg-muted/10 p-2.5 space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-muted-foreground">
                  Medicine #{idx + 1}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => removeMedication(idx)}
                  className="h-6 w-6 p-0 text-red-400 hover:text-red-300 hover:bg-red-900/20"
                  aria-label="Remove medication"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
              <div className={`grid ${compact ? "grid-cols-1" : "grid-cols-2 sm:grid-cols-5"} gap-2`}>
                <Input
                  value={med.name}
                  onChange={(e) => updateMedication(idx, "name", e.target.value)}
                  placeholder="Medication Name"
                  className={`h-8 text-xs bg-background border-emerald-900/20 ${
                    compact ? "" : "sm:col-span-2"
                  }`}
                />
                <Input
                  value={med.purpose}
                  onChange={(e) => updateMedication(idx, "purpose", e.target.value)}
                  placeholder="Purpose"
                  className="h-8 text-xs bg-background border-emerald-900/20"
                />
                <Input
                  value={med.dosage}
                  onChange={(e) => updateMedication(idx, "dosage", e.target.value)}
                  placeholder="Dosage (e.g. 500mg)"
                  className="h-8 text-xs bg-background border-emerald-900/20"
                />
                <Input
                  value={med.route}
                  list="rx-route-options"
                  onChange={(e) => updateMedication(idx, "route", e.target.value)}
                  placeholder="Route (Oral)"
                  className="h-8 text-xs bg-background border-emerald-900/20"
                />
                <Input
                  value={med.frequency}
                  onChange={(e) => updateMedication(idx, "frequency", e.target.value)}
                  placeholder="Frequency (e.g. Twice daily after meals for 5 days)"
                  className={`h-8 text-xs bg-background border-emerald-900/20 ${
                    compact ? "" : "col-span-2 sm:col-span-5"
                  }`}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Small Prescription Notes Section */}
      <div className="space-y-1.5">
        <Label htmlFor="rx-notes" className="text-xs font-semibold uppercase tracking-wide text-emerald-400">
          Prescription Notes & Advice
        </Label>
        <Textarea
          id="rx-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Write additional instructions, diet/rest advice, follow-up date, or warning signs..."
          className="min-h-[85px] text-xs bg-background border-emerald-900/20"
        />
      </div>

      {/* Actions */}
      <div className="flex flex-wrap gap-2 pt-1">
        <Button
          type="button"
          onClick={() => handleSave(true)}
          disabled={saving}
          className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-xs h-9 min-w-[160px]"
        >
          {saving ? (
            <>
              <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
              Processing...
            </>
          ) : (
            <>
              <Send className="h-3.5 w-3.5 mr-1.5" />
              {savedMeta ? "Update & Email PDF" : "Save & Email PDF"}
            </>
          )}
        </Button>

        <Button
          type="button"
          variant="outline"
          onClick={() => handleSave(false)}
          disabled={saving}
          className="border-emerald-900/30 text-xs h-9"
        >
          <Save className="h-3.5 w-3.5 mr-1.5" />
          Save Draft
        </Button>

        {savedMeta && (
          <Button
            type="button"
            variant="outline"
            asChild
            className="border-emerald-900/30 text-xs h-9"
          >
            <a
              href={`/api/prescriptions/${appointmentId}/pdf`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Download className="h-3.5 w-3.5 mr-1.5" />
              Download PDF
            </a>
          </Button>
        )}
      </div>
    </div>
  );
}
