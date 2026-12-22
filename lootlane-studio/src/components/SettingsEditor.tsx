import { Plus, Trash2 } from 'lucide-react';
import type { SiteSettingsRecord } from '../types';

interface SettingsEditorProps {
  settings: SiteSettingsRecord;
  onSave: (next: SiteSettingsRecord) => void;
}

export function SettingsEditor({ settings, onSave }: SettingsEditorProps) {
  const patch = (next: Partial<SiteSettingsRecord>) => {
    onSave({ ...settings, ...next });
  };

  const socialLinks = settings.socialLinks ?? [];

  return (
    <div className="space-y-5 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-[#E9E0DC]">Website Settings</h1>
        <p className="mt-1 text-xs text-[#A99E9E]">
          Global copy, points label, social links, and transparency notices stored in
          content/settings.json.
        </p>
      </div>

      <div className="studio-panel rounded-2xl p-6 space-y-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs text-[#A99E9E]">Site Title</label>
            <input
              className="studio-input"
              value={settings.siteTitle}
              onChange={(e) => patch({ siteTitle: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[#A99E9E]">Points Unit Label</label>
            <input
              className="studio-input"
              value={settings.pointsUnitLabel}
              onChange={(e) => patch({ pointsUnitLabel: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs text-[#A99E9E]">Tagline</label>
            <input
              className="studio-input"
              value={settings.siteTagline}
              onChange={(e) => patch({ siteTagline: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs text-[#A99E9E]">Subtitle</label>
            <textarea
              rows={2}
              className="studio-input"
              value={settings.siteSubtitle}
              onChange={(e) => patch({ siteSubtitle: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs text-[#A99E9E]">SEO Meta Description</label>
            <textarea
              rows={2}
              className="studio-input"
              value={settings.metaDescription}
              onChange={(e) => patch({ metaDescription: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs text-[#A99E9E]">Static Edition Notice</label>
            <textarea
              rows={3}
              className="studio-input"
              value={settings.staticModeNotice}
              onChange={(e) => patch({ staticModeNotice: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs text-[#A99E9E]">Footer Disclaimer</label>
            <textarea
              rows={2}
              className="studio-input"
              value={settings.footerText}
              onChange={(e) => patch({ footerText: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs text-[#A99E9E]">
              External Contact URL (optional https://)
            </label>
            <input
              className="studio-input"
              placeholder="https://..."
              value={settings.contactUrl ?? ''}
              onChange={(e) => patch({ contactUrl: e.target.value })}
            />
          </div>
        </div>

        <div className="space-y-3 border-t border-[#E9E0DC]/10 pt-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#E9E0DC]">Footer Social Links</h2>
            <button
              type="button"
              onClick={() =>
                patch({ socialLinks: [...socialLinks, { label: 'Discord', url: 'https://' }] })
              }
              className="studio-btn-ghost inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Link</span>
            </button>
          </div>
          {socialLinks.length === 0 ? (
            <p className="text-xs text-[#A99E9E]">No social links added yet.</p>
          ) : (
            <div className="space-y-2">
              {socialLinks.map((link, idx) => (
                <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                  <input
                    className="studio-input sm:col-span-4"
                    placeholder="Label"
                    value={link.label}
                    onChange={(e) =>
                      patch({
                        socialLinks: socialLinks.map((l, i) =>
                          i === idx ? { ...l, label: e.target.value } : l,
                        ),
                      })
                    }
                  />
                  <input
                    className="studio-input sm:col-span-7"
                    placeholder="https://..."
                    value={link.url}
                    onChange={(e) =>
                      patch({
                        socialLinks: socialLinks.map((l, i) =>
                          i === idx ? { ...l, url: e.target.value } : l,
                        ),
                      })
                    }
                  />
                  <button
                    type="button"
                    onClick={() =>
                      patch({ socialLinks: socialLinks.filter((_, i) => i !== idx) })
                    }
                    className="flex items-center justify-center rounded-lg border border-[#E9E0DC]/10 text-[#A99E9E] hover:text-[#D69A85] sm:col-span-1"
                    aria-label="Remove social link"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
