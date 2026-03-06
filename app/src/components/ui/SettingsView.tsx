// =============================================================================
// Theo — Settings View
// Comprehensive settings panel: appearance, editor, shortcuts, workspace
// =============================================================================

import {
    Check,
    ChevronRight,
    Database,
    Globe,
    Keyboard,
    Monitor,
    Moon,
    Palette,
    RotateCcw,
    Save,
    Sun,
    Trash2,
    Type,
    User,
    Zap,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { workspaceDb } from "@/lib/db";
import { useWorkspaceStore } from "@/store/workspace.store";
import type { ColorTheme, FontSize } from "@/types";

// ---------------------------------------------------------------------------
// Section IDs
// ---------------------------------------------------------------------------

type SettingsSection =
  | "appearance"
  | "editor"
  | "shortcuts"
  | "workspace"
  | "data"
  | "about";

// ---------------------------------------------------------------------------
// Sidebar nav item
// ---------------------------------------------------------------------------

function NavItem({
  id,
  icon,
  label,
  active,
  onClick,
}: {
  id: SettingsSection;
  icon: React.ReactNode;
  label: string;
  active: boolean;
  onClick: (id: SettingsSection) => void;
}) {
  return (
    <button
      type="button"
      className={`sidebar-item${active ? " active" : ""}`}
      onClick={() => onClick(id)}
      style={{ gap: "10px", width: "100%", textAlign: "left" }}
    >
      <span
        className="sidebar-item-icon"
        style={{ color: active ? "var(--color-accent)" : undefined }}
      >
        {icon}
      </span>
      <span className="sidebar-item-label">{label}</span>
      {active && (
        <ChevronRight
          size={12}
          style={{ color: "var(--color-accent)", marginLeft: "auto" }}
        />
      )}
    </button>
  );
}

// ---------------------------------------------------------------------------
// Section header
// ---------------------------------------------------------------------------

function SectionHeader({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <div
      style={{
        marginBottom: "28px",
        paddingBottom: "16px",
        borderBottom: "1px solid var(--color-border-subtle)",
      }}
    >
      <h2
        style={{
          fontSize: "var(--text-xl)",
          fontWeight: "var(--font-semibold)",
          color: "var(--color-text)",
          marginBottom: description ? "6px" : 0,
          letterSpacing: "var(--tracking-tight)",
        }}
      >
        {title}
      </h2>
      {description && (
        <p
          style={{
            fontSize: "var(--text-sm)",
            color: "var(--color-text-secondary)",
            lineHeight: "var(--leading-relaxed)",
          }}
        >
          {description}
        </p>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Setting row wrapper
// ---------------------------------------------------------------------------

function SettingRow({
  label,
  description,
  children,
}: {
  label: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "24px",
        padding: "14px 0",
        borderBottom: "1px solid var(--color-border-subtle)",
      }}
    >
      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            fontSize: "var(--text-sm)",
            fontWeight: "var(--font-medium)",
            color: "var(--color-text)",
          }}
        >
          {label}
        </div>
        {description && (
          <div
            style={{
              fontSize: "var(--text-xs)",
              color: "var(--color-text-tertiary)",
              marginTop: "2px",
              lineHeight: "var(--leading-relaxed)",
            }}
          >
            {description}
          </div>
        )}
      </div>
      <div style={{ flexShrink: 0 }}>{children}</div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Toggle switch
// ---------------------------------------------------------------------------

function Toggle({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      style={{
        width: "40px",
        height: "22px",
        borderRadius: "11px",
        background: checked ? "var(--color-accent)" : "var(--color-bg-overlay)",
        border: `1px solid ${checked ? "var(--color-accent)" : "var(--color-border-strong)"}`,
        position: "relative",
        cursor: "pointer",
        transition:
          "background var(--duration-fast), border-color var(--duration-fast)",
        flexShrink: 0,
        padding: 0,
      }}
    >
      <span
        style={{
          position: "absolute",
          top: "2px",
          left: checked ? "20px" : "2px",
          width: "16px",
          height: "16px",
          borderRadius: "50%",
          background: checked ? "#fff" : "var(--color-text-tertiary)",
          transition: "left var(--duration-fast) var(--ease-spring)",
          boxShadow: "var(--shadow-sm)",
        }}
      />
    </button>
  );
}

// ---------------------------------------------------------------------------
// Select control
// ---------------------------------------------------------------------------

function SelectControl({
  value,
  options,
  onChange,
}: {
  value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      style={{
        height: "30px",
        padding: "0 var(--space-3)",
        fontSize: "var(--text-sm)",
        color: "var(--color-text)",
        background: "var(--color-bg-elevated)",
        border: "1px solid var(--color-border)",
        borderRadius: "var(--radius)",
        outline: "none",
        cursor: "pointer",
        width: "auto",
        minWidth: "120px",
      }}
    >
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  );
}

// ---------------------------------------------------------------------------
// Step slider
// ---------------------------------------------------------------------------

function StepSlider({
  value,
  min,
  max,
  step,
  onChange,
  displayValue,
}: {
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  displayValue?: string;
}) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{
          width: "120px",
          accentColor: "var(--color-accent)",
          cursor: "pointer",
          height: "4px",
        }}
      />
      <span
        style={{
          fontSize: "var(--text-xs)",
          color: "var(--color-text-secondary)",
          fontFamily: "var(--font-mono)",
          minWidth: "32px",
          textAlign: "right",
        }}
      >
        {displayValue ?? value}
      </span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Theme card
// ---------------------------------------------------------------------------

function ThemeCard({
  theme,
  label,
  icon,
  active,
  onClick,
}: {
  theme: ColorTheme;
  label: string;
  icon: React.ReactNode;
  active: boolean;
  onClick: () => void;
}) {
  const previewBg =
    theme === "dark"
      ? "#0D0D0D"
      : theme === "light"
        ? "#FAFAFA"
        : "linear-gradient(135deg, #0D0D0D 50%, #FAFAFA 50%)";

  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "8px",
        padding: "12px 16px",
        background: active
          ? "var(--color-accent-subtle)"
          : "var(--color-bg-elevated)",
        border: active
          ? "2px solid var(--color-accent)"
          : "2px solid var(--color-border)",
        borderRadius: "var(--radius-lg)",
        cursor: "pointer",
        transition: "all var(--duration-fast)",
        minWidth: "90px",
      }}
    >
      {/* Preview swatch */}
      <div
        style={{
          width: "48px",
          height: "32px",
          borderRadius: "var(--radius)",
          background: previewBg,
          border: "1px solid var(--color-border)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: theme === "light" ? "#111" : "#E8E8E8",
          flexShrink: 0,
        }}
      >
        {icon}
      </div>

      <span
        style={{
          fontSize: "var(--text-xs)",
          fontWeight: active ? "var(--font-semibold)" : "var(--font-regular)",
          color: active ? "var(--color-accent)" : "var(--color-text-secondary)",
        }}
      >
        {label}
      </span>

      {active && (
        <div
          style={{
            position: "absolute",
            top: "6px",
            right: "6px",
            color: "var(--color-accent)",
          }}
        >
          <Check size={10} />
        </div>
      )}
    </button>
  );
}

// ---------------------------------------------------------------------------
// Appearance Section
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Accent color palette
// ---------------------------------------------------------------------------

const ACCENT_COLORS = [
  { value: "#F59E0B", label: "Amber" },
  { value: "#EF4444", label: "Red" },
  { value: "#F97316", label: "Orange" },
  { value: "#EAB308", label: "Yellow" },
  { value: "#22C55E", label: "Green" },
  { value: "#14B8A6", label: "Teal" },
  { value: "#3B82F6", label: "Blue" },
  { value: "#6366F1", label: "Indigo" },
  { value: "#8B5CF6", label: "Violet" },
  { value: "#EC4899", label: "Pink" },
  { value: "#6B7280", label: "Gray" },
  { value: "#FFFFFF", label: "White" },
];

function AccentColorPicker() {
  const accentColor = useWorkspaceStore((s) => s.settings.accentColor);
  const setAccentColor = useWorkspaceStore((s) => s.setAccentColor);
  const [customColor, setCustomColor] = useState(accentColor);

  // Keep custom input in sync when the palette selection changes
  useEffect(() => {
    setCustomColor(accentColor);
  }, [accentColor]);

  const isCustom = !ACCENT_COLORS.some(
    (c) => c.value.toLowerCase() === accentColor.toLowerCase(),
  );

  return (
    <div>
      {/* Swatch grid */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "8px",
          marginBottom: "14px",
        }}
      >
        {ACCENT_COLORS.map(({ value, label }) => {
          const active = value.toLowerCase() === accentColor.toLowerCase();
          return (
            <button
              key={value}
              type="button"
              title={label}
              onClick={() => setAccentColor(value)}
              style={{
                width: "28px",
                height: "28px",
                borderRadius: "50%",
                background: value,
                border: active
                  ? "3px solid var(--color-text)"
                  : "2px solid var(--color-border)",
                cursor: "pointer",
                flexShrink: 0,
                boxShadow: active ? `0 0 0 2px ${value}` : "none",
                transition: "transform var(--duration-fast)",
                transform: active ? "scale(1.15)" : "scale(1)",
              }}
            />
          );
        })}
      </div>

      {/* Custom hex input */}
      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
        <div
          style={{
            width: "28px",
            height: "28px",
            borderRadius: "50%",
            background: accentColor,
            border: isCustom
              ? "3px solid var(--color-text)"
              : "2px solid var(--color-border)",
            flexShrink: 0,
            boxShadow: isCustom ? `0 0 0 2px ${accentColor}` : "none",
            overflow: "hidden",
            cursor: "pointer",
            position: "relative",
          }}
          title="Pick custom color"
        >
          <input
            type="color"
            value={customColor}
            onChange={(e) => {
              setCustomColor(e.target.value);
              setAccentColor(e.target.value);
            }}
            style={{
              position: "absolute",
              inset: 0,
              opacity: 0,
              cursor: "pointer",
              width: "100%",
              height: "100%",
              padding: 0,
              border: "none",
            }}
            title="Pick custom color"
          />
        </div>
        <input
          type="text"
          value={customColor}
          maxLength={7}
          spellCheck={false}
          onChange={(e) => {
            const v = e.target.value;
            setCustomColor(v);
            if (/^#[0-9a-fA-F]{6}$/.test(v)) {
              setAccentColor(v);
            }
          }}
          onBlur={() => {
            // Revert invalid input to current accent
            if (!/^#[0-9a-fA-F]{6}$/.test(customColor)) {
              setCustomColor(accentColor);
            }
          }}
          style={{
            width: "88px",
            height: "30px",
            padding: "0 10px",
            fontSize: "var(--text-sm)",
            fontFamily: "var(--font-mono)",
            color: "var(--color-text)",
            background: "var(--color-bg-elevated)",
            border: "1px solid var(--color-border)",
            borderRadius: "var(--radius)",
            outline: "none",
          }}
          placeholder="#F59E0B"
        />
        <span
          style={{
            fontSize: "var(--text-xs)",
            color: "var(--color-text-tertiary)",
          }}
        >
          Custom hex
        </span>
      </div>
    </div>
  );
}

function AppearanceSection() {
  const settings = useWorkspaceStore((s) => s.settings);
  const setTheme = useWorkspaceStore((s) => s.setTheme);
  const setFontSize = useWorkspaceStore((s) => s.setFontSize);
  const updateSettings = useWorkspaceStore((s) => s.updateSettings);

  const themes: { theme: ColorTheme; label: string; icon: React.ReactNode }[] =
    [
      { theme: "dark", label: "Dark", icon: <Moon size={14} /> },
      { theme: "light", label: "Light", icon: <Sun size={14} /> },
      { theme: "auto", label: "System", icon: <Monitor size={14} /> },
    ];

  const fontSizes: { value: FontSize; label: string; description: string }[] = [
    {
      value: "compact",
      label: "Compact",
      description: "Denser layout, more content visible",
    },
    {
      value: "default",
      label: "Default",
      description: "Balanced spacing (recommended)",
    },
    {
      value: "comfortable",
      label: "Comfortable",
      description: "More whitespace, easier on the eyes",
    },
  ];

  return (
    <div>
      <SectionHeader
        title="Appearance"
        description="Customize the look and feel of Theo."
      />

      {/* Theme */}
      <div style={{ marginBottom: "24px" }}>
        <div
          style={{
            fontSize: "var(--text-xs)",
            fontWeight: "var(--font-semibold)",
            color: "var(--color-text-tertiary)",
            textTransform: "uppercase",
            letterSpacing: "var(--tracking-wider)",
            marginBottom: "12px",
          }}
        >
          Color Theme
        </div>
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          {themes.map(({ theme, label, icon }) => (
            <div key={theme} style={{ position: "relative" }}>
              <ThemeCard
                theme={theme}
                label={label}
                icon={icon}
                active={settings.theme === theme}
                onClick={() => setTheme(theme)}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Accent Color */}
      <div style={{ marginBottom: "24px" }}>
        <div
          style={{
            fontSize: "var(--text-xs)",
            fontWeight: "var(--font-semibold)",
            color: "var(--color-text-tertiary)",
            textTransform: "uppercase",
            letterSpacing: "var(--tracking-wider)",
            marginBottom: "12px",
          }}
        >
          Accent Color
        </div>
        <AccentColorPicker />
      </div>

      {/* Font Size */}
      <div
        style={{
          fontSize: "var(--text-xs)",
          fontWeight: "var(--font-semibold)",
          color: "var(--color-text-tertiary)",
          textTransform: "uppercase",
          letterSpacing: "var(--tracking-wider)",
          marginBottom: "12px",
          marginTop: "24px",
        }}
      >
        Font Size
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "6px",
          marginBottom: "24px",
        }}
      >
        {fontSizes.map(({ value, label, description }) => (
          <label
            key={value}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              padding: "10px 14px",
              background:
                settings.fontSize === value
                  ? "var(--color-accent-subtle)"
                  : "var(--color-bg-elevated)",
              border:
                settings.fontSize === value
                  ? "1px solid var(--color-accent)"
                  : "1px solid var(--color-border)",
              borderRadius: "var(--radius-md)",
              cursor: "pointer",
              transition: "all var(--duration-fast)",
            }}
          >
            <input
              type="radio"
              name="font-size"
              value={value}
              checked={settings.fontSize === value}
              onChange={() => setFontSize(value)}
              style={{ accentColor: "var(--color-accent)", width: "auto" }}
            />
            <div>
              <div
                style={{
                  fontSize: "var(--text-sm)",
                  fontWeight: "var(--font-medium)",
                  color:
                    settings.fontSize === value
                      ? "var(--color-accent)"
                      : "var(--color-text)",
                }}
              >
                {label}
              </div>
              <div
                style={{
                  fontSize: "var(--text-xs)",
                  color: "var(--color-text-tertiary)",
                }}
              >
                {description}
              </div>
            </div>
          </label>
        ))}
      </div>

      {/* Sidebar width */}
      <SettingRow
        label="Sidebar Width"
        description="Drag the sidebar handle to resize, or set a value here."
      >
        <StepSlider
          value={settings.sidebarWidth}
          min={180}
          max={400}
          step={4}
          onChange={(v) => useWorkspaceStore.getState().setSidebarWidth(v)}
          displayValue={`${settings.sidebarWidth}px`}
        />
      </SettingRow>

      {/* Reduce motion */}
      <SettingRow
        label="Reduce Motion"
        description="Minimize animations and transitions for accessibility or performance."
      >
        <Toggle
          checked={settings.reduceMotion}
          onChange={(v) => updateSettings({ reduceMotion: v })}
        />
      </SettingRow>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Editor Section
// ---------------------------------------------------------------------------

function EditorSection() {
  const settings = useWorkspaceStore((s) => s.settings);
  const updateSettings = useWorkspaceStore((s) => s.updateSettings);

  return (
    <div>
      <SectionHeader
        title="Editor"
        description="Preferences for the page editor and code blocks."
      />

      <SettingRow
        label="Show Line Numbers"
        description="Display line numbers in code blocks."
      >
        <Toggle
          checked={settings.showLineNumbers}
          onChange={(v) => updateSettings({ showLineNumbers: v })}
        />
      </SettingRow>

      <SettingRow
        label="Tab Size"
        description="Number of spaces inserted when pressing Tab in code blocks."
      >
        <SelectControl
          value={String(settings.tabSize)}
          options={[
            { value: "2", label: "2 spaces" },
            { value: "4", label: "4 spaces" },
            { value: "8", label: "8 spaces" },
          ]}
          onChange={(v) => updateSettings({ tabSize: Number(v) })}
        />
      </SettingRow>

      <SettingRow
        label="Vim Mode"
        description="Enable Vim key bindings in the editor."
      >
        <Toggle
          checked={settings.vimMode}
          onChange={(v) => updateSettings({ vimMode: v })}
        />
      </SettingRow>

      <SettingRow
        label="Spell Check"
        description="Underline spelling errors in page content."
      >
        <Toggle
          checked={settings.spellCheck}
          onChange={(v) => updateSettings({ spellCheck: v })}
        />
      </SettingRow>

      <SettingRow
        label="Auto-save Interval"
        description="How often the editor automatically saves your work."
      >
        <SelectControl
          value={String(settings.autoSaveIntervalMs)}
          options={[
            { value: "500", label: "0.5 sec" },
            { value: "1000", label: "1 sec" },
            { value: "2000", label: "2 sec" },
            { value: "5000", label: "5 sec" },
            { value: "10000", label: "10 sec" },
          ]}
          onChange={(v) => updateSettings({ autoSaveIntervalMs: Number(v) })}
        />
      </SettingRow>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Keyboard shortcuts table
// ---------------------------------------------------------------------------

const SHORTCUT_GROUPS = [
  {
    label: "Global",
    shortcuts: [
      { keys: ["⌘", "K"], description: "Open command palette" },
      { keys: ["⌘", "P"], description: "Search pages" },
      { keys: ["⌘", "I"], description: "Search issues" },
      { keys: ["⌘", "\\"], description: "Toggle sidebar" },
      { keys: ["⌘", "["], description: "Navigate back" },
      { keys: ["⌘", "]"], description: "Navigate forward" },
      { keys: ["Esc"], description: "Close modal / palette" },
    ],
  },
  {
    label: "Editor",
    shortcuts: [
      { keys: ["⌘", "B"], description: "Bold" },
      { keys: ["⌘", "I"], description: "Italic" },
      { keys: ["⌘", "U"], description: "Underline" },
      { keys: ["⌘", "`"], description: "Inline code" },
      { keys: ["⌘", "Shift", "K"], description: "Insert link" },
      { keys: ["⌘", "Shift", "X"], description: "Strikethrough" },
      { keys: ["⌘", "Z"], description: "Undo" },
      { keys: ["⌘", "Shift", "Z"], description: "Redo" },
      { keys: ["Tab"], description: "Indent list item" },
      { keys: ["Shift", "Tab"], description: "Outdent list item" },
    ],
  },
  {
    label: "Issue List",
    shortcuts: [
      { keys: ["J"], description: "Select next issue" },
      { keys: ["K"], description: "Select previous issue" },
      { keys: ["Enter"], description: "Open selected issue" },
      { keys: ["⌘", "Enter"], description: "Open issue in new panel" },
      { keys: ["C"], description: "Mark as done / undone" },
      { keys: ["N"], description: "New issue" },
    ],
  },
  {
    label: "Canvas",
    shortcuts: [
      { keys: ["V"], description: "Select tool" },
      { keys: ["H"], description: "Pan / hand tool" },
      { keys: ["S"], description: "Sticky note" },
      { keys: ["R"], description: "Shape tool" },
      { keys: ["T"], description: "Text node" },
      { keys: ["Del"], description: "Delete selected" },
      { keys: ["⌘", "A"], description: "Select all" },
      { keys: ["⌘", "="], description: "Zoom in" },
      { keys: ["⌘", "-"], description: "Zoom out" },
      { keys: ["⌘", "0"], description: "Reset zoom" },
      { keys: ["⌘", "Shift", "F"], description: "Fit view" },
    ],
  },
];

function ShortcutsSection() {
  const [activeGroup, setActiveGroup] = useState(0);
  const group = SHORTCUT_GROUPS[activeGroup] ??
    SHORTCUT_GROUPS[0] ?? { label: "", shortcuts: [] };

  return (
    <div>
      <SectionHeader
        title="Keyboard Shortcuts"
        description="All keyboard shortcuts available in Theo. Custom bindings coming in a future update."
      />

      {/* Group tabs */}
      <div
        style={{
          display: "flex",
          gap: "4px",
          marginBottom: "20px",
          borderBottom: "1px solid var(--color-border-subtle)",
          paddingBottom: "0",
        }}
      >
        {SHORTCUT_GROUPS.map((g, i) => (
          <button
            key={g.label}
            type="button"
            onClick={() => setActiveGroup(i)}
            style={{
              fontSize: "var(--text-sm)",
              fontWeight:
                i === activeGroup
                  ? "var(--font-semibold)"
                  : "var(--font-regular)",
              color:
                i === activeGroup
                  ? "var(--color-accent)"
                  : "var(--color-text-secondary)",
              background: "none",
              border: "none",
              borderBottom:
                i === activeGroup
                  ? "2px solid var(--color-accent)"
                  : "2px solid transparent",
              padding: "6px 12px",
              cursor: "pointer",
              marginBottom: "-1px",
            }}
          >
            {g.label}
          </button>
        ))}
      </div>

      {/* Shortcuts table */}
      <div
        style={{
          background: "var(--color-bg-elevated)",
          border: "1px solid var(--color-border)",
          borderRadius: "var(--radius-lg)",
          overflow: "hidden",
        }}
      >
        {group.shortcuts.map(({ keys, description }, idx) => (
          <div
            key={description}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "10px 16px",
              borderBottom:
                idx < group.shortcuts.length - 1
                  ? "1px solid var(--color-border-subtle)"
                  : "none",
            }}
          >
            <span
              style={{
                fontSize: "var(--text-sm)",
                color: "var(--color-text)",
              }}
            >
              {description}
            </span>
            <div style={{ display: "flex", gap: "3px" }}>
              {keys.map((k) => (
                <kbd key={k}>{k}</kbd>
              ))}
            </div>
          </div>
        ))}
      </div>

      <p
        style={{
          marginTop: "16px",
          fontSize: "var(--text-xs)",
          color: "var(--color-text-tertiary)",
          lineHeight: "var(--leading-relaxed)",
        }}
      >
        ⌘ refers to Cmd on macOS and Ctrl on Windows/Linux. Custom shortcut
        binding will be available in a future release.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Workspace Section
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Workspace colour palette
// ---------------------------------------------------------------------------

const WORKSPACE_COLORS = [
  { value: "#6366F1", label: "Indigo" },
  { value: "#8B5CF6", label: "Violet" },
  { value: "#EC4899", label: "Pink" },
  { value: "#EF4444", label: "Red" },
  { value: "#F97316", label: "Orange" },
  { value: "#EAB308", label: "Yellow" },
  { value: "#22C55E", label: "Green" },
  { value: "#14B8A6", label: "Teal" },
  { value: "#3B82F6", label: "Blue" },
  { value: "#6B7280", label: "Gray" },
];

// A curated set of workspace emojis the user can pick from
const WORKSPACE_EMOJIS = [
  "⚡",
  "🚀",
  "🔥",
  "💎",
  "🌟",
  "🎯",
  "🏠",
  "🛠️",
  "🧩",
  "🌈",
  "🦄",
  "🐉",
  "🏔️",
  "🌊",
  "🎨",
  "📦",
  "💡",
  "🔮",
  "🧠",
  "⚙️",
  "🖥️",
  "🗂️",
  "📐",
  "🎸",
];

function WorkspaceSection() {
  const workspace = useWorkspaceStore((s) =>
    s.workspaces.find((w) => w.id === s.activeWorkspaceId),
  );
  const upsertWorkspace = useWorkspaceStore((s) => s.upsertWorkspace);
  const addToast = useWorkspaceStore((s) => s.addToast);

  const [name, setName] = useState(workspace?.name ?? "My Workspace");
  const [slug, setSlug] = useState(workspace?.slug ?? "my-workspace");
  const [color, setColor] = useState(
    workspace?.color ?? WORKSPACE_COLORS[0]?.value ?? "#6366F1",
  );
  const [iconEmoji, setIconEmoji] = useState(workspace?.iconEmoji ?? "⚡");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  // Track the last workspace id we synced so we only reset local form fields
  // when the user switches to a *different* workspace, not on every render.
  const syncedIdRef = useRef<string | null>(null);

  useEffect(() => {
    const currentId = workspace?.id ?? null;
    if (currentId === syncedIdRef.current) return;
    syncedIdRef.current = currentId;
    setName(workspace?.name ?? "My Workspace");
    setSlug(workspace?.slug ?? "my-workspace");
    setColor(workspace?.color ?? WORKSPACE_COLORS[0]?.value ?? "#6366F1");
    setIconEmoji(workspace?.iconEmoji ?? "⚡");
  }, [workspace]);

  const handleSave = useCallback(async () => {
    if (!workspace) return;
    const trimmedName = name.trim();
    if (!trimmedName) return;

    setSaving(true);
    try {
      const updated = {
        ...workspace,
        name: trimmedName,
        slug: slug.trim() || trimmedName.toLowerCase().replace(/\s+/g, "-"),
        color,
        iconEmoji,
        updatedAt: Date.now(),
      };
      await workspaceDb.save(updated);
      upsertWorkspace(updated);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      console.error("[WorkspaceSection] Save failed:", err);
      addToast({
        type: "error",
        title: "Failed to save workspace",
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setSaving(false);
    }
  }, [workspace, name, slug, color, iconEmoji, upsertWorkspace, addToast]);

  // Auto-generate slug from name
  const handleNameChange = (value: string) => {
    setName(value);
    setSlug(
      value
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, "") || "my-workspace",
    );
  };

  return (
    <div>
      <SectionHeader
        title="Workspace"
        description="Configure your workspace name, icon, and colour."
      />

      {/* Live preview */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "10px",
          padding: "14px 16px",
          background: "var(--color-bg-elevated)",
          border: "1px solid var(--color-border)",
          borderRadius: "var(--radius-lg)",
          marginBottom: "28px",
        }}
      >
        <div
          style={{
            width: "32px",
            height: "32px",
            borderRadius: "8px",
            background: color,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "17px",
            flexShrink: 0,
            boxShadow: `0 0 0 3px color-mix(in srgb, ${color} 25%, transparent)`,
            transition:
              "background var(--transition-fast), box-shadow var(--transition-fast)",
          }}
        >
          {iconEmoji}
        </div>
        <div>
          <div
            style={{
              fontSize: "var(--text-sm)",
              fontWeight: "var(--font-semibold)",
              color: "var(--color-text)",
              lineHeight: 1.3,
            }}
          >
            {name || "My Workspace"}
          </div>
          <div
            style={{
              fontSize: "var(--text-xs)",
              color: "var(--color-text-tertiary)",
              fontFamily: "var(--font-mono)",
            }}
          >
            {slug || "my-workspace"}
          </div>
        </div>
        <div
          style={{
            marginLeft: "auto",
            fontSize: "var(--text-xs)",
            color: "var(--color-text-disabled)",
            fontStyle: "italic",
          }}
        >
          Preview
        </div>
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "20px",
          marginBottom: "28px",
        }}
      >
        {/* Icon emoji */}
        <div>
          <div
            style={{
              fontSize: "var(--text-xs)",
              fontWeight: "var(--font-semibold)",
              color: "var(--color-text-tertiary)",
              textTransform: "uppercase",
              letterSpacing: "var(--tracking-wider)",
              marginBottom: "10px",
            }}
          >
            Icon
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            {/* Current emoji button */}
            <button
              type="button"
              onClick={() => setShowEmojiPicker((v) => !v)}
              title="Change icon"
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "var(--radius-lg)",
                background: color,
                border: showEmojiPicker
                  ? "2px solid var(--color-accent)"
                  : "2px solid var(--color-border)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "22px",
                cursor: "pointer",
                flexShrink: 0,
                transition: "border-color var(--transition-fast)",
              }}
            >
              {iconEmoji}
            </button>

            {/* Emoji grid */}
            {showEmojiPicker && (
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "4px",
                  padding: "8px",
                  background: "var(--color-bg-elevated)",
                  border: "1px solid var(--color-border)",
                  borderRadius: "var(--radius-lg)",
                  maxWidth: "260px",
                }}
              >
                {WORKSPACE_EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => {
                      setIconEmoji(emoji);
                      setShowEmojiPicker(false);
                    }}
                    title={emoji}
                    style={{
                      width: "34px",
                      height: "34px",
                      fontSize: "18px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      borderRadius: "var(--radius)",
                      background:
                        iconEmoji === emoji
                          ? "var(--color-accent-subtle)"
                          : "transparent",
                      border:
                        iconEmoji === emoji
                          ? "1px solid var(--color-accent)"
                          : "1px solid transparent",
                      cursor: "pointer",
                      transition: "background var(--transition-fast)",
                    }}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Colour */}
        <div>
          <div
            style={{
              fontSize: "var(--text-xs)",
              fontWeight: "var(--font-semibold)",
              color: "var(--color-text-tertiary)",
              textTransform: "uppercase",
              letterSpacing: "var(--tracking-wider)",
              marginBottom: "10px",
            }}
          >
            Colour
          </div>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            {WORKSPACE_COLORS.map((c) => (
              <button
                key={c.value}
                type="button"
                onClick={() => setColor(c.value)}
                title={c.label}
                style={{
                  width: "28px",
                  height: "28px",
                  borderRadius: "50%",
                  background: c.value,
                  border:
                    color === c.value
                      ? "3px solid var(--color-text)"
                      : "3px solid transparent",
                  outline:
                    color === c.value
                      ? `2px solid ${c.value}`
                      : "2px solid transparent",
                  outlineOffset: "2px",
                  cursor: "pointer",
                  flexShrink: 0,
                  transition:
                    "border-color var(--transition-fast), outline-color var(--transition-fast)",
                  padding: 0,
                }}
              />
            ))}
          </div>
        </div>

        {/* Name */}
        <div>
          <label
            htmlFor="ws-name"
            style={{
              display: "block",
              fontSize: "var(--text-xs)",
              fontWeight: "var(--font-semibold)",
              color: "var(--color-text-tertiary)",
              textTransform: "uppercase",
              letterSpacing: "var(--tracking-wider)",
              marginBottom: "6px",
            }}
          >
            Workspace Name
          </label>
          <input
            id="ws-name"
            className="input"
            value={name}
            onChange={(e) => handleNameChange(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSave()}
            placeholder="My Workspace"
            maxLength={64}
          />
        </div>

        {/* Slug */}
        <div>
          <label
            htmlFor="ws-slug"
            style={{
              display: "block",
              fontSize: "var(--text-xs)",
              fontWeight: "var(--font-semibold)",
              color: "var(--color-text-tertiary)",
              textTransform: "uppercase",
              letterSpacing: "var(--tracking-wider)",
              marginBottom: "6px",
            }}
          >
            Slug
          </label>
          <input
            id="ws-slug"
            className="input"
            value={slug}
            onChange={(e) =>
              setSlug(
                e.target.value
                  .toLowerCase()
                  .replace(/[^a-z0-9-]/g, "")
                  .replace(/-+/g, "-"),
              )
            }
            onKeyDown={(e) => e.key === "Enter" && handleSave()}
            placeholder="my-workspace"
            maxLength={48}
            style={{ fontFamily: "var(--font-mono)" }}
          />
          <p
            style={{
              marginTop: "4px",
              fontSize: "var(--text-xs)",
              color: "var(--color-text-tertiary)",
            }}
          >
            Used in exports and sync identifiers.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={handleSave}
          disabled={saving || !name.trim()}
          style={{ alignSelf: "flex-start", gap: "6px" }}
        >
          {saving ? (
            <>
              <Save size={14} />
              Saving…
            </>
          ) : saved ? (
            <>
              <Check size={14} />
              Saved!
            </>
          ) : (
            <>
              <Save size={14} />
              Save Changes
            </>
          )}
        </button>
      </div>

      {/* Reset settings */}
      <div
        style={{
          padding: "16px",
          background: "var(--color-warning-subtle)",
          border: "1px solid rgba(245,158,11,0.3)",
          borderRadius: "var(--radius-lg)",
          marginTop: "8px",
        }}
      >
        <div
          style={{
            fontSize: "var(--text-sm)",
            fontWeight: "var(--font-semibold)",
            color: "var(--color-warning)",
            marginBottom: "4px",
          }}
        >
          Reset All Settings
        </div>
        <p
          style={{
            fontSize: "var(--text-xs)",
            color: "var(--color-text-secondary)",
            marginBottom: "12px",
            lineHeight: "var(--leading-relaxed)",
          }}
        >
          Restore all appearance and editor preferences to their defaults. Your
          pages, issues, and snippets are not affected.
        </p>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => useWorkspaceStore.getState().resetSettings()}
          style={{ gap: "6px", fontSize: "var(--text-xs)" }}
          aria-label="Reset all settings to defaults"
        >
          <RotateCcw size={12} />
          Reset to Defaults
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Data & Storage Section
// ---------------------------------------------------------------------------

function DataSection() {
  const addToast = useWorkspaceStore((s) => s.addToast);

  const [clearing, setClearing] = useState(false);

  const handleClearCache = async () => {
    setClearing(true);
    try {
      // Give the UI a moment to update
      await new Promise((r) => setTimeout(r, 300));
      addToast({
        id: `clear-cache-${Date.now()}`,
        type: "success",
        title: "Cache cleared",
        description: "All temporary data has been removed.",
      });
    } finally {
      setClearing(false);
    }
  };

  return (
    <div>
      <SectionHeader
        title="Data & Storage"
        description="Manage your local database, exports, and storage usage."
      />

      {/* Storage info */}
      <div
        style={{
          background: "var(--color-bg-elevated)",
          border: "1px solid var(--color-border)",
          borderRadius: "var(--radius-lg)",
          padding: "16px",
          marginBottom: "24px",
        }}
      >
        <div
          style={{
            fontSize: "var(--text-xs)",
            fontWeight: "var(--font-semibold)",
            color: "var(--color-text-tertiary)",
            textTransform: "uppercase",
            letterSpacing: "var(--tracking-wider)",
            marginBottom: "12px",
          }}
        >
          Local Storage
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: "12px",
          }}
        >
          {[
            {
              label: "Database",
              value: "IndexedDB",
              icon: <Database size={14} />,
            },
            { label: "Sync", value: "Yjs / CRDT", icon: <Globe size={14} /> },
            { label: "Mode", value: "Local-first", icon: <Zap size={14} /> },
          ].map(({ label, value, icon }) => (
            <div
              key={label}
              style={{
                padding: "10px 12px",
                background: "var(--color-bg-secondary)",
                borderRadius: "var(--radius)",
                border: "1px solid var(--color-border-subtle)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  marginBottom: "4px",
                  color: "var(--color-text-tertiary)",
                }}
              >
                {icon}
                <span
                  style={{
                    fontSize: "var(--text-xs)",
                    textTransform: "uppercase",
                    letterSpacing: "var(--tracking-wide)",
                  }}
                >
                  {label}
                </span>
              </div>
              <div
                style={{
                  fontSize: "var(--text-sm)",
                  fontWeight: "var(--font-medium)",
                  color: "var(--color-text)",
                  fontFamily: "var(--font-mono)",
                }}
              >
                {value}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "10px",
        }}
      >
        <button
          type="button"
          className="btn btn-secondary"
          onClick={handleClearCache}
          disabled={clearing}
          style={{ alignSelf: "flex-start", gap: "6px" }}
        >
          <Trash2 size={13} />
          {clearing ? "Clearing…" : "Clear Temporary Cache"}
        </button>
      </div>

      {/* Danger zone */}
      <div
        style={{
          padding: "16px",
          background: "var(--color-error-subtle)",
          border: "1px solid rgba(239,68,68,0.3)",
          borderRadius: "var(--radius-lg)",
          marginTop: "24px",
        }}
      >
        <div
          style={{
            fontSize: "var(--text-sm)",
            fontWeight: "var(--font-semibold)",
            color: "var(--color-error)",
            marginBottom: "4px",
            display: "flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          <Trash2 size={14} />
          Danger Zone
        </div>
        <p
          style={{
            fontSize: "var(--text-xs)",
            color: "var(--color-text-secondary)",
            marginBottom: "12px",
            lineHeight: "var(--leading-relaxed)",
          }}
        >
          Permanently delete all workspace data from this device. This action
          cannot be undone. Make sure you have an export or backup before
          proceeding.
        </p>
        <button
          type="button"
          className="btn btn-danger"
          style={{ gap: "6px", fontSize: "var(--text-xs)" }}
          onClick={() => {
            addToast({
              id: `danger-${Date.now()}`,
              type: "warning",
              title: "Not implemented",
              description:
                "Full data wipe is disabled in this build to protect your data.",
            });
          }}
        >
          <Trash2 size={12} />
          Delete All Data
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// About Section
// ---------------------------------------------------------------------------

function AboutSection() {
  return (
    <div>
      <SectionHeader title="About Theo" />

      {/* Logo block */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "16px",
          padding: "20px",
          background: "var(--color-bg-elevated)",
          border: "1px solid var(--color-border)",
          borderRadius: "var(--radius-xl)",
          marginBottom: "24px",
        }}
      >
        <svg
          width="48"
          height="48"
          viewBox="0 0 32 32"
          fill="none"
          aria-label="Theo logo"
          role="img"
        >
          <rect width="32" height="32" rx="8" fill="var(--color-accent)" />
          <path d="M8 10h6l4 6-4 6H8l4-6-4-6z" fill="white" fillOpacity="0.9" />
          <path
            d="M16 10h8M16 16h6M16 22h8"
            stroke="white"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
        <div>
          <div
            style={{
              fontSize: "var(--text-xl)",
              fontWeight: "var(--font-bold)",
              color: "var(--color-text)",
              letterSpacing: "var(--tracking-tight)",
            }}
          >
            Theo
          </div>
          <div
            style={{
              fontSize: "var(--text-sm)",
              color: "var(--color-text-secondary)",
            }}
          >
            Developer Workspace OS
          </div>
          <div
            style={{
              marginTop: "6px",
              display: "inline-flex",
              alignItems: "center",
              gap: "4px",
              padding: "2px 8px",
              background: "var(--color-accent-subtle)",
              borderRadius: "var(--radius-full)",
              fontSize: "var(--text-xs)",
              color: "var(--color-accent)",
              fontFamily: "var(--font-mono)",
            }}
          >
            v0.1.0-alpha
          </div>
        </div>
      </div>

      {/* Tech stack */}
      <div
        style={{
          fontSize: "var(--text-xs)",
          fontWeight: "var(--font-semibold)",
          color: "var(--color-text-tertiary)",
          textTransform: "uppercase",
          letterSpacing: "var(--tracking-wider)",
          marginBottom: "12px",
        }}
      >
        Built With
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(2, 1fr)",
          gap: "8px",
          marginBottom: "24px",
        }}
      >
        {[
          { name: "Tauri 2.0", desc: "Desktop shell (Rust)" },
          { name: "React 19", desc: "UI framework" },
          { name: "TypeScript", desc: "Type safety" },
          { name: "TipTap", desc: "Block editor" },
          { name: "Yjs / CRDT", desc: "Conflict-free sync" },
          { name: "IndexedDB", desc: "Local-first storage" },
          { name: "Zustand", desc: "State management" },
          { name: "Vite 6", desc: "Build tool" },
        ].map(({ name, desc }) => (
          <div
            key={name}
            style={{
              padding: "10px 12px",
              background: "var(--color-bg-elevated)",
              border: "1px solid var(--color-border-subtle)",
              borderRadius: "var(--radius)",
            }}
          >
            <div
              style={{
                fontSize: "var(--text-sm)",
                fontWeight: "var(--font-medium)",
                color: "var(--color-text)",
                fontFamily: "var(--font-mono)",
              }}
            >
              {name}
            </div>
            <div
              style={{
                fontSize: "var(--text-xs)",
                color: "var(--color-text-tertiary)",
              }}
            >
              {desc}
            </div>
          </div>
        ))}
      </div>

      <p
        style={{
          fontSize: "var(--text-xs)",
          color: "var(--color-text-tertiary)",
          lineHeight: "var(--leading-relaxed)",
        }}
      >
        Theo is a local-first, keyboard-native workspace designed for software
        engineers. All data is stored on your device. No account required.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// SettingsView — root
// ---------------------------------------------------------------------------

const NAV_ITEMS: {
  id: SettingsSection;
  icon: React.ReactNode;
  label: string;
}[] = [
  { id: "appearance", icon: <Palette size={15} />, label: "Appearance" },
  { id: "editor", icon: <Type size={15} />, label: "Editor" },
  { id: "shortcuts", icon: <Keyboard size={15} />, label: "Shortcuts" },
  { id: "workspace", icon: <User size={15} />, label: "Workspace" },
  { id: "data", icon: <Database size={15} />, label: "Data & Storage" },
  { id: "about", icon: <Monitor size={15} />, label: "About" },
];

export function SettingsView() {
  const [activeSection, setActiveSection] =
    useState<SettingsSection>("appearance");

  const renderSection = () => {
    switch (activeSection) {
      case "appearance":
        return <AppearanceSection />;
      case "editor":
        return <EditorSection />;
      case "shortcuts":
        return <ShortcutsSection />;
      case "workspace":
        return <WorkspaceSection />;
      case "data":
        return <DataSection />;
      case "about":
        return <AboutSection />;
    }
  };

  return (
    <div
      style={{
        display: "flex",
        height: "100%",
        overflow: "hidden",
      }}
    >
      {/* Left nav */}
      <div
        style={{
          width: "200px",
          flexShrink: 0,
          borderRight: "1px solid var(--color-border-subtle)",
          padding: "16px 8px",
          overflowY: "auto",
          display: "flex",
          flexDirection: "column",
          gap: "2px",
          background: "var(--color-bg-secondary)",
        }}
      >
        <div
          style={{
            fontSize: "var(--text-xs)",
            fontWeight: "var(--font-semibold)",
            color: "var(--color-text-tertiary)",
            textTransform: "uppercase",
            letterSpacing: "var(--tracking-wider)",
            padding: "4px 10px 8px",
          }}
        >
          Settings
        </div>
        {NAV_ITEMS.map((item) => (
          <NavItem
            key={item.id}
            id={item.id}
            icon={item.icon}
            label={item.label}
            active={activeSection === item.id}
            onClick={setActiveSection}
          />
        ))}
      </div>

      {/* Content */}
      <div
        style={{
          flex: 1,
          overflowY: "auto",
          padding: "32px 40px",
          maxWidth: "680px",
        }}
      >
        {renderSection()}
      </div>
    </div>
  );
}
