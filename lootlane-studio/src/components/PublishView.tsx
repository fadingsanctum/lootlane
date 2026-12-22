import { useState } from 'react';
import { CheckCircle2, ExternalLink, FolderOpen, Hammer, ShieldCheck, XCircle } from 'lucide-react';
import type { StudioRuntimeMode } from '../studioApi';
import type { ValidationReport } from '../types';

interface PublishViewProps {
  runtimeMode: StudioRuntimeMode;
  onValidate: () => Promise<{ ok: boolean; report: ValidationReport | null; rawOutput: string }>;
  onBuild: () => Promise<{ ok: boolean; output: string }>;
  onPreview: () => Promise<{ url: string }>;
  onOpenDist: () => Promise<{ path: string }>;
}

export function PublishView({
  runtimeMode,
  onValidate,
  onBuild,
  onPreview,
  onOpenDist,
}: PublishViewProps) {
  const [validating, setValidating] = useState(false);
  const [building, setBuilding] = useState(false);
  const [validation, setValidation] = useState<{
    ok: boolean;
    report: ValidationReport | null;
    rawOutput: string;
  } | null>(null);
  const [buildResult, setBuildResult] = useState<{ ok: boolean; output: string } | null>(null);
  const [previewMsg, setPreviewMsg] = useState<string | null>(null);
  const [distMsg, setDistMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const runValidate = async () => {
    setValidating(true);
    setErrorMsg(null);
    try {
      const res = await onValidate();
      setValidation(res);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Validation failed.');
    } finally {
      setValidating(false);
    }
  };

  const runBuild = async () => {
    setBuilding(true);
    setErrorMsg(null);
    try {
      const res = await onBuild();
      setBuildResult(res);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Build failed.');
    } finally {
      setBuilding(false);
    }
  };

  const runPreview = async () => {
    setErrorMsg(null);
    try {
      const res = await onPreview();
      setPreviewMsg(
        runtimeMode === 'electron'
          ? `Preview server running locally at ${res.url}`
          : 'Switched to live Lootlane website view with your saved changes.',
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not open preview.');
    }
  };

  const runOpenDist = async () => {
    setErrorMsg(null);
    try {
      const res = await onOpenDist();
      setDistMsg(
        runtimeMode === 'electron'
          ? `Opened ${res.path}`
          : `Static build ready at: ${res.path}`,
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not locate dist/ folder.');
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-[#E9E0DC]">Validate &amp; Publish</h1>
        <p className="mt-1 text-xs text-[#A99E9E]">
          Run the checks, compile your static dist/ folder, preview live changes, and deploy to your
          static hosting provider.
        </p>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-[#98434B]/60 bg-[#49232B]/45 px-4 py-3 text-xs text-[#E9E0DC]">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="studio-panel rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-[#E9E0DC]">
            <ShieldCheck className="h-4 w-4 text-[#D69A85]" />
            <span>1. Validate JSON &amp; Images</span>
          </div>
          <p className="text-xs text-[#A99E9E]">
            Checks schemas, duplicate IDs, Free vs. Points LP rules, missing local images, URL
            safety, and secret guards.
          </p>
          <button
            type="button"
            disabled={validating}
            onClick={() => void runValidate()}
            className="studio-btn-primary rounded-lg px-4 py-2 text-xs font-semibold disabled:opacity-50"
          >
            {validating ? 'Validating...' : 'Run Validator'}
          </button>
        </div>

        <div className="studio-panel rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-[#E9E0DC]">
            <Hammer className="h-4 w-4 text-[#D69A85]" />
            <span>2. Build Production Site</span>
          </div>
          <p className="text-xs text-[#A99E9E]">
            Runs validation and compiles the self-contained static website into dist/.
          </p>
          <button
            type="button"
            disabled={building}
            onClick={() => void runBuild()}
            className="studio-btn-primary rounded-lg px-4 py-2 text-xs font-semibold disabled:opacity-50"
          >
            {building ? 'Building...' : 'Build dist/'}
          </button>
        </div>

        <div className="studio-panel rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-[#E9E0DC]">
            <ExternalLink className="h-4 w-4 text-[#D69A85]" />
            <span>3. Preview Website</span>
          </div>
          <p className="text-xs text-[#A99E9E]">
            {runtimeMode === 'electron'
              ? 'Starts an offline preview server bound strictly to 127.0.0.1 serving dist/.'
              : 'Opens the live connected Lootlane website showing your saved content immediately.'}
          </p>
          <button
            type="button"
            onClick={() => void runPreview()}
            className="studio-btn-ghost rounded-lg px-4 py-2 text-xs font-medium"
          >
            {runtimeMode === 'electron' ? 'Open Local Preview' : 'View Live Website'}
          </button>
          {previewMsg && <p className="font-mono-tabular text-[11px] text-[#D69A85]">{previewMsg}</p>}
        </div>

        <div className="studio-panel rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-[#E9E0DC]">
            <FolderOpen className="h-4 w-4 text-[#D69A85]" />
            <span>4. Deploy Static Output</span>
          </div>
          <p className="text-xs text-[#A99E9E]">
            {runtimeMode === 'electron'
              ? 'Open dist/ in Windows Explorer to upload to Cloudflare Pages, Netlify, or Vercel.'
              : 'Check the built dist/ output path ready to deploy to your static host.'}
          </p>
          <button
            type="button"
            onClick={() => void runOpenDist()}
            className="studio-btn-ghost rounded-lg px-4 py-2 text-xs font-medium"
          >
            {runtimeMode === 'electron' ? 'Open dist/ Folder' : 'Check dist/ Path'}
          </button>
          {distMsg && <p className="font-mono-tabular text-[11px] text-[#D69A85] break-all">{distMsg}</p>}
        </div>
      </div>

      {validation && (
        <div className="studio-panel rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold">
            {validation.ok ? (
              <>
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                <span className="text-[#E9E0DC]">Validation Passed</span>
              </>
            ) : (
              <>
                <XCircle className="h-4 w-4 text-[#D69A85]" />
                <span className="text-[#E9E0DC]">Validation Found Issues</span>
              </>
            )}
          </div>

          {validation.report ? (
            <>
              <p className="font-mono-tabular text-xs text-[#A99E9E]">
                {validation.report.counts.rewards} rewards · {validation.report.counts.funSurveys}{' '}
                surveys · {validation.report.counts.offers} offers ·{' '}
                {validation.report.counts.events} events · {validation.report.counts.errors} errors
                · {validation.report.counts.warnings} warnings
              </p>
              {validation.report.issues.length > 0 && (
                <div className="divide-y divide-[#E9E0DC]/10 text-xs">
                  {validation.report.issues.map((issue, i) => (
                    <div key={`${issue.file}-${i}`} className="py-2">
                      <span className="font-semibold text-[#D69A85]">
                        [{issue.severity.toUpperCase()}] {issue.file} ({issue.location})
                      </span>
                      <p className="text-[#E9E0DC]/85">{issue.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <pre className="overflow-x-auto rounded-lg bg-[#141214] p-3 text-[11px] text-[#A99E9E]">
              {validation.rawOutput}
            </pre>
          )}
        </div>
      )}

      {buildResult && (
        <div className="studio-panel rounded-2xl p-5 space-y-2">
          <p className="text-sm font-bold text-[#E9E0DC]">
            {buildResult.ok ? 'Production Build Succeeded' : 'Production Build Failed'}
          </p>
          <pre className="max-h-64 overflow-auto rounded-lg bg-[#141214] p-3 text-[11px] text-[#A99E9E]">
            {buildResult.output}
          </pre>
        </div>
      )}
    </div>
  );
}
