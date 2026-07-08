import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Database, Loader2, Save, Server, SlidersHorizontal } from 'lucide-react'
import { toast } from 'sonner'
import {
  fetchDataSourceSettings,
  fetchLLMSettings,
  fetchVibeHealth,
  updateDataSourceSettings,
  updateLLMSettings,
} from '@/api/vibeClient'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { DataSourceSettings, LLMProviderOption, LLMSettings } from '@/types/vibe'
import { humanizeError } from '@/utils/errors'

type LLMFormState = {
  provider: string
  model_name: string
  base_url: string
  temperature: number
  timeout_seconds: number
  max_retries: number
  reasoning_effort: string
}

function toForm(settings: LLMSettings): LLMFormState {
  return {
    provider: settings.provider,
    model_name: settings.model_name,
    base_url: settings.base_url,
    temperature: settings.temperature,
    timeout_seconds: settings.timeout_seconds,
    max_retries: settings.max_retries,
    reasoning_effort: settings.reasoning_effort || '',
  }
}

const fieldClass =
  'w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/30 disabled:opacity-60'

export function ResearchSettingsPage() {
  const [vibeOnline, setVibeOnline] = useState<boolean | null>(null)
  const [settings, setSettings] = useState<LLMSettings | null>(null)
  const [dataSettings, setDataSettings] = useState<DataSourceSettings | null>(null)
  const [form, setForm] = useState<LLMFormState | null>(null)
  const [apiKey, setApiKey] = useState('')
  const [clearApiKey, setClearApiKey] = useState(false)
  const [tushareToken, setTushareToken] = useState('')
  const [clearTushareToken, setClearTushareToken] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [dataSaving, setDataSaving] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    fetchVibeHealth().then((ok) => {
      if (alive) setVibeOnline(ok)
    })
    Promise.allSettled([fetchLLMSettings(), fetchDataSourceSettings()])
      .then(([llmResult, dataResult]) => {
        if (!alive) return
        if (llmResult.status === 'fulfilled') {
          setSettings(llmResult.value)
          setForm(toForm(llmResult.value))
        } else {
          setLoadError(
            humanizeError(
              llmResult.reason instanceof Error ? llmResult.reason.message : '加载 LLM 设置失败',
            ),
          )
        }
        if (dataResult.status === 'fulfilled') {
          setDataSettings(dataResult.value)
        } else if (llmResult.status !== 'fulfilled') {
          setLoadError((prev) =>
            prev ??
            humanizeError(
              dataResult.reason instanceof Error ? dataResult.reason.message : '加载数据源设置失败',
            ),
          )
        }
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [])

  const providers = settings?.providers ?? []
  const selectedProvider = useMemo<LLMProviderOption | undefined>(
    () => providers.find((p) => p.name === form?.provider),
    [form?.provider, providers],
  )

  const onProviderChange = (name: string) => {
    const provider = providers.find((p) => p.name === name)
    if (!provider || !form) return
    setForm({
      ...form,
      provider: provider.name,
      model_name: provider.default_model,
      base_url: provider.default_base_url,
    })
    setApiKey('')
    setClearApiKey(false)
  }

  const submitLlm = async (e: FormEvent) => {
    e.preventDefault()
    if (!form) return
    setSaving(true)
    try {
      const updated = await updateLLMSettings({
        ...form,
        api_key: apiKey.trim() || undefined,
        clear_api_key: clearApiKey,
      })
      setSettings(updated)
      setForm(toForm(updated))
      setApiKey('')
      setClearApiKey(false)
      toast.success('LLM 设置已保存')
    } catch (err) {
      toast.error(humanizeError(err instanceof Error ? err.message : '保存失败'))
    } finally {
      setSaving(false)
    }
  }

  const submitData = async (e: FormEvent) => {
    e.preventDefault()
    setDataSaving(true)
    try {
      const updated = await updateDataSourceSettings({
        tushare_token: tushareToken.trim() || undefined,
        clear_tushare_token: clearTushareToken,
      })
      setDataSettings(updated)
      setTushareToken('')
      setClearTushareToken(false)
      toast.success('数据源设置已保存')
    } catch (err) {
      toast.error(humanizeError(err instanceof Error ? err.message : '保存失败'))
    } finally {
      setDataSaving(false)
    }
  }

  const apiKeyDisabled = !selectedProvider?.api_key_required || clearApiKey
  const keyStatus = settings?.api_key_configured
    ? `已配置${settings.api_key_hint ? ` (${settings.api_key_hint})` : ''}`
    : selectedProvider?.api_key_required
      ? '未配置 — 留空则保持现有密钥'
      : '此提供商无需 API Key'

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-bold tracking-tight">研究引擎设置</h1>
          <Badge variant={vibeOnline ? 'outline' : 'destructive'}>
            Vibe {vibeOnline ? '在线' : vibeOnline === false ? '离线' : '检测中'}
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          配置 Vibe 侧车的 LLM 与数据源，写入{' '}
          <code className="text-xs">~/.vibe-trading/.env</code>。不含 IM 通道与实盘交易。
        </p>
        <Link to="/research/agent" className="text-sm text-primary hover:underline">
          ← 返回研究台
        </Link>
      </div>

      {loading && (
        <div className="flex items-center justify-center gap-2 rounded-xl border py-16 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          加载设置…
        </div>
      )}

      {!loading && loadError && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {loadError}
          <p className="mt-2 text-xs text-muted-foreground">
            请确认 Vibe 侧车已启动（<code>vibe-trading serve --port 8899</code>）。
          </p>
        </div>
      )}

      {!loading && form && settings && dataSettings && (
        <>
          <form onSubmit={submitLlm} className="space-y-4 rounded-xl border bg-card p-5">
            <div className="flex items-center gap-2">
              <Server className="size-4 text-primary" />
              <h2 className="font-semibold">LLM 模型</h2>
            </div>
            <p className="text-xs text-muted-foreground">配置文件：{settings.env_path}</p>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-sm">
                <span className="text-muted-foreground">提供商</span>
                <select
                  value={form.provider}
                  onChange={(e) => onProviderChange(e.target.value)}
                  className={fieldClass}
                >
                  {providers.map((p) => (
                    <option key={p.name} value={p.name}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1 text-sm">
                <span className="text-muted-foreground">模型</span>
                <Input
                  value={form.model_name}
                  onChange={(e) => setForm({ ...form, model_name: e.target.value })}
                />
              </label>
              <label className="col-span-full space-y-1 text-sm">
                <span className="text-muted-foreground">Base URL</span>
                <Input
                  value={form.base_url}
                  onChange={(e) => setForm({ ...form, base_url: e.target.value })}
                />
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <label className="space-y-1 text-sm">
                <span className="text-muted-foreground">Temperature</span>
                <Input
                  type="number"
                  step="0.1"
                  min={0}
                  max={2}
                  value={form.temperature}
                  onChange={(e) => setForm({ ...form, temperature: Number(e.target.value) })}
                />
              </label>
              <label className="space-y-1 text-sm">
                <span className="text-muted-foreground">超时（秒）</span>
                <Input
                  type="number"
                  min={30}
                  value={form.timeout_seconds}
                  onChange={(e) => setForm({ ...form, timeout_seconds: Number(e.target.value) })}
                />
              </label>
              <label className="space-y-1 text-sm">
                <span className="text-muted-foreground">重试次数</span>
                <Input
                  type="number"
                  min={0}
                  max={10}
                  value={form.max_retries}
                  onChange={(e) => setForm({ ...form, max_retries: Number(e.target.value) })}
                />
              </label>
            </div>

            <label className="block space-y-1 text-sm">
              <span className="text-muted-foreground">Reasoning effort（可选）</span>
              <Input
                value={form.reasoning_effort}
                onChange={(e) => setForm({ ...form, reasoning_effort: e.target.value })}
                placeholder="如 medium / high"
              />
            </label>

            <div className="space-y-2 rounded-lg border bg-muted/20 p-3">
              <div className="flex items-center gap-2 text-sm font-medium">
                <SlidersHorizontal className="size-3.5" />
                API Key
              </div>
              <p className="text-xs text-muted-foreground">{keyStatus}</p>
              {selectedProvider?.api_key_env && (
                <p className="text-xs text-muted-foreground">
                  环境变量：<code>{selectedProvider.api_key_env}</code>
                </p>
              )}
              <Input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                disabled={apiKeyDisabled}
                placeholder={clearApiKey ? '将清除现有密钥' : '输入新密钥（留空保持不变）'}
                autoComplete="off"
              />
              {settings.api_key_configured && (
                <label className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={clearApiKey}
                    onChange={(e) => setClearApiKey(e.target.checked)}
                  />
                  清除已保存的 API Key
                </label>
              )}
            </div>

            <Button type="submit" disabled={saving}>
              {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
              保存 LLM 设置
            </Button>
          </form>

          <form onSubmit={submitData} className="space-y-4 rounded-xl border bg-card p-5">
            <div className="flex items-center gap-2">
              <Database className="size-4 text-primary" />
              <h2 className="font-semibold">数据源</h2>
            </div>
            <p className="text-xs text-muted-foreground">配置文件：{dataSettings.env_path}</p>

            <div className="space-y-2 rounded-lg border bg-muted/20 p-3">
              <p className="text-sm font-medium">Tushare Token</p>
              <p className="text-xs text-muted-foreground">
                {dataSettings.tushare_token_configured
                  ? `已配置${dataSettings.tushare_token_hint ? ` (${dataSettings.tushare_token_hint})` : ''}`
                  : '未配置'}
              </p>
              <Input
                type="password"
                value={tushareToken}
                onChange={(e) => setTushareToken(e.target.value)}
                disabled={clearTushareToken}
                placeholder={clearTushareToken ? '将清除现有 Token' : '输入新 Token（留空保持不变）'}
                autoComplete="off"
              />
              {dataSettings.tushare_token_configured && (
                <label className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={clearTushareToken}
                    onChange={(e) => setClearTushareToken(e.target.checked)}
                  />
                  清除 Tushare Token
                </label>
              )}
            </div>

            <p className="text-xs text-muted-foreground">
              Baostock：{dataSettings.baostock_installed ? '已安装' : '未安装'} —{' '}
              {dataSettings.baostock_message}
            </p>

            <Button type="submit" disabled={dataSaving} variant="outline">
              {dataSaving ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Save className="size-4" />
              )}
              保存数据源
            </Button>
          </form>
        </>
      )}
    </div>
  )
}
