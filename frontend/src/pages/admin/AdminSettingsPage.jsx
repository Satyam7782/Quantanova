import { Lock, Save, SlidersHorizontal } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ErrorState,
  FormField,
  Input,
  LoadingState,
  SectionHeading,
} from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { usePageMeta } from '../../hooks/usePageMeta';
import { useToast } from '../../hooks/useToast';
import { adminService } from '../../services/adminService';
import { CLUB_IDENTITY } from '../../utils/constants';

export function AdminSettingsPage() {
  usePageMeta({
    title: 'Website Settings',
    description: 'Configure official contact details, social links, homepage banner copy, and platform registration flags.',
  });

  const { user } = useAuth();
  const { addToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [settings, setSettings] = useState([]);
  const [draftValues, setDraftValues] = useState({});
  const [savingKey, setSavingKey] = useState('');

  const canEdit = user?.role === 'SUPER_ADMIN';

  async function loadSettings() {
    setLoading(true);
    setError('');
    try {
      const res = await adminService.listSettings();
      const rows = res?.data || [];
      setSettings(rows);
      const map = {};
      rows.forEach((s) => {
        map[s.settingKey] = s.settingValue || '';
      });
      setDraftValues(map);
    } catch (err) {
      setError(err?.message || 'Unable to load website settings.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSettings();
  }, []);

  async function handleSave(key) {
    const val = (draftValues[key] ?? '').trim();
    if (!val && !['allowed_university_email_domains'].includes(key)) {
      addToast({ title: 'Validation', message: 'Setting value cannot be empty.', tone: 'warning' });
      return;
    }
    setSavingKey(key);
    try {
      await adminService.updateSetting(key, val || ' ');
      addToast({ title: 'Setting Updated', message: `${key} saved to system_settings.`, tone: 'success' });
      await loadSettings();
    } catch (err) {
      addToast({ title: 'Update Blocked', message: err?.message || 'Unable to update setting.', tone: 'warning' });
    } finally {
      setSavingKey('');
    }
  }

  if (loading) return <LoadingState message="Loading website configuration..." />;
  if (error) return <ErrorState title="Settings Unavailable" message={error} onRetry={loadSettings} />;

  return (
    <div className="space-y-8">
      <SectionHeading
        as="h1"
        eyebrow="Platform Configuration"
        title="Website &amp; Governance Settings"
        subtitle="Manage official contact info, social references, homepage announcements, and admission policy toggles."
      />

      <Card goldAccent>
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Lock className="h-4 w-4 text-[#D4AF37]" aria-hidden="true" />
              <span>Protected Institutional Branding (Read-Only)</span>
            </CardTitle>
            <Badge variant="gold">University Policy Locked</Badge>
          </div>
          <CardDescription>
            Official university and club identity fields cannot be modified without institutional approval.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div>
            <span className="block text-[#B8B8B8]">Official Club Name</span>
            <span className="text-[#FFFFFF] font-medium">{CLUB_IDENTITY.name}</span>
          </div>
          <div>
            <span className="block text-[#B8B8B8]">Institution</span>
            <span className="text-[#FFFFFF] font-medium">{CLUB_IDENTITY.institution}</span>
          </div>
          <div>
            <span className="block text-[#B8B8B8]">Tagline</span>
            <span className="text-[#F5B041] font-medium">{CLUB_IDENTITY.tagline}</span>
          </div>
          <div>
            <span className="block text-[#B8B8B8]">Brand Statement</span>
            <span className="text-[#FFFFFF]">{CLUB_IDENTITY.brandStatement}</span>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-semibold text-[#FFFFFF] flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-[#D4AF37]" aria-hidden="true" />
            <span>Dynamic Website &amp; Policy Keys</span>
          </h3>
          {!canEdit && <Badge variant="outline">Read-Only (President View)</Badge>}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {settings.map((s) => (
            <Card key={s.settingKey} className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-mono text-xs text-[#F5B041]">{s.settingKey}</p>
                  <p className="text-xs text-[#B8B8B8] mt-0.5">{s.description}</p>
                </div>
              </div>
              <FormField label="Configured Value">
                <div className="flex gap-2">
                  <Input
                    disabled={!canEdit}
                    value={draftValues[s.settingKey] ?? ''}
                    onChange={(e) =>
                      setDraftValues((prev) => ({ ...prev, [s.settingKey]: e.target.value }))
                    }
                  />
                  {canEdit && (
                    <Button
                      variant="outline"
                      size="sm"
                      loading={savingKey === s.settingKey}
                      leftIcon={Save}
                      onClick={() => handleSave(s.settingKey)}
                    >
                      Save
                    </Button>
                  )}
                </div>
              </FormField>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
