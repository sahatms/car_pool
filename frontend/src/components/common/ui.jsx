// Komponen tampilan bersama untuk panel admin.
// Sengaja dibuat sederhana: hanya pembungkus markup + kelas CSS "ui-*".
import { useEffect } from "react";
import Icon from "./Icon";

/* ---------- Header halaman ---------- */
export function PageHeader({ title, description, actions }) {
    return (
        <div className="ui-page-header">
            <div className="ui-page-heading">
                <h1>{title}</h1>
                {description && <p>{description}</p>}
            </div>
            {actions && <div className="ui-page-actions">{actions}</div>}
        </div>
    );
}

/* ---------- Kartu konten ---------- */
export function Card({ title, subtitle, actions, children, className = "", flush = false }) {
    return (
        <section className={`ui-card ${flush ? "ui-card--flush" : ""} ${className}`}>
            {(title || actions) && (
                <div className="ui-card-header">
                    <div>
                        {title && <h2>{title}</h2>}
                        {subtitle && <p>{subtitle}</p>}
                    </div>
                    {actions && <div className="ui-card-actions">{actions}</div>}
                </div>
            )}
            {children}
        </section>
    );
}

/* ---------- Tombol ---------- */
const BUTTON_ICONS = {
    detail: "eye",
    edit: "edit",
    delete: "trash",
};

// Tombol aksi kecil pada baris tabel: detail | edit | delete | neutral | success | primary
// compact = hanya ikon (label tetap tersedia sebagai tooltip & aria-label).
export function ActionButton({ variant = "neutral", icon, compact = false, children, ...props }) {
    const iconName = icon || BUTTON_ICONS[variant];
    const label = typeof children === "string" ? children : undefined;

    return (
        <button
            type="button"
            className={`ui-action ui-action--${variant} ${compact ? "ui-action--compact" : ""}`}
            title={compact ? label : undefined}
            aria-label={compact ? label : undefined}
            {...props}
        >
            {iconName && <Icon name={iconName} size={15} />}
            {!compact && <span>{children}</span>}
        </button>
    );
}

export function ActionGroup({ children }) {
    return <div className="ui-actions">{children}</div>;
}

// Tombol umum: primary | secondary | danger | ghost | success
export function Button({ variant = "primary", icon, children, className = "", type = "button", ...props }) {
    return (
        <button type={type} className={`ui-btn ui-btn--${variant} ${className}`} {...props}>
            {icon && <Icon name={icon} size={16} />}
            {children && <span>{children}</span>}
        </button>
    );
}

/* ---------- Badge status ---------- */
// tone: info | success | warning | danger | neutral
export function StatusBadge({ tone = "neutral", children }) {
    return <span className={`ui-badge ui-badge--${tone}`}>{children}</span>;
}

/* ---------- Status kosong / memuat / error ---------- */
export function LoadingState({ text = "Memuat data..." }) {
    return (
        <div className="ui-state">
            <span className="ui-spinner" aria-hidden="true" />
            <p>{text}</p>
        </div>
    );
}

export function EmptyState({ icon = "inbox", title, description, action }) {
    return (
        <div className="ui-state">
            <span className="ui-state-icon">
                <Icon name={icon} size={26} />
            </span>
            {title && <h3>{title}</h3>}
            {description && <p>{description}</p>}
            {action}
        </div>
    );
}

export function ErrorState({ message, onRetry }) {
    return (
        <div className="ui-state ui-state--error">
            <span className="ui-state-icon">
                <Icon name="alert" size={26} />
            </span>
            <h3>Data gagal dimuat</h3>
            <p>{message}</p>
            {onRetry && (
                <Button variant="secondary" icon="refresh" onClick={onRetry}>
                    Coba lagi
                </Button>
            )}
        </div>
    );
}

/* ---------- Tabel ---------- */
// Hanya area tabel yang di-scroll horizontal; halaman tidak ikut melebar.
export function TableWrap({ children }) {
    return <div className="ui-table-wrap">{children}</div>;
}

/* ---------- Form ---------- */
export function Field({ label, required, hint, error, full = false, children }) {
    return (
        <label className={`ui-field ${full ? "ui-field--full" : ""} ${error ? "has-error" : ""}`}>
            <span className="ui-field-label">
                {label}
                {required && <em aria-hidden="true">*</em>}
            </span>
            {children}
            {error ? (
                <small className="ui-field-error">{error}</small>
            ) : (
                hint && <small className="ui-field-hint">{hint}</small>
            )}
        </label>
    );
}

export function FormGrid({ children, columns = 2 }) {
    return <div className={`ui-form-grid ui-form-grid--${columns}`}>{children}</div>;
}

export function FormAlert({ children }) {
    if (!children) return null;

    return (
        <div className="ui-form-alert" role="alert">
            <Icon name="alert" size={16} />
            <div>{children}</div>
        </div>
    );
}

/* ---------- Modal ---------- */
// Header + tombol tutup, isi yang dapat di-scroll, footer tetap terlihat.
export function Modal({
    title,
    subtitle,
    onClose,
    children,
    footer,
    size = "md",
    busy = false,
}) {
    useEffect(() => {
        function handleKey(event) {
            if (event.key === "Escape" && !busy) onClose?.();
        }

        document.addEventListener("keydown", handleKey);
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        return () => {
            document.removeEventListener("keydown", handleKey);
            document.body.style.overflow = previousOverflow;
        };
    }, [onClose, busy]);

    return (
        <div
            className="ui-modal-overlay"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget && !busy) onClose?.();
            }}
        >
            <div className={`ui-modal ui-modal--${size}`} role="dialog" aria-modal="true">
                <header className="ui-modal-header">
                    <div>
                        <h2>{title}</h2>
                        {subtitle && <p>{subtitle}</p>}
                    </div>
                    <button
                        type="button"
                        className="ui-modal-close"
                        onClick={onClose}
                        disabled={busy}
                        aria-label="Tutup"
                    >
                        <Icon name="close" size={18} />
                    </button>
                </header>

                <div className="ui-modal-body">{children}</div>

                {footer && <footer className="ui-modal-footer">{footer}</footer>}
            </div>
        </div>
    );
}

// Modal form: tombol simpan di footer tetap terhubung dengan <form> lewat atribut form.
export function FormModal({
    formId,
    title,
    subtitle,
    onClose,
    onSubmit,
    saving,
    submitLabel = "Simpan",
    size = "md",
    children,
}) {
    return (
        <Modal
            title={title}
            subtitle={subtitle}
            onClose={onClose}
            size={size}
            busy={saving}
            footer={
                <>
                    <Button variant="secondary" onClick={onClose} disabled={saving}>
                        Batal
                    </Button>
                    <Button type="submit" form={formId} disabled={saving}>
                        {saving ? "Menyimpan..." : submitLabel}
                    </Button>
                </>
            }
        >
            <form id={formId} onSubmit={onSubmit} noValidate={false}>
                {children}
            </form>
        </Modal>
    );
}

/* ---------- Konfirmasi hapus ---------- */
export function ConfirmDeleteModal({
    title = "Hapus data?",
    description,
    details = [],
    note = "Tindakan ini tidak dapat dibatalkan.",
    confirmLabel = "Ya, hapus",
    deleting = false,
    error,
    onConfirm,
    onClose,
}) {
    return (
        <Modal
            title={title}
            onClose={onClose}
            size="sm"
            busy={deleting}
            footer={
                <>
                    <Button variant="secondary" onClick={onClose} disabled={deleting}>
                        Batal
                    </Button>
                    <Button variant="danger" icon="trash" onClick={onConfirm} disabled={deleting}>
                        {deleting ? "Menghapus..." : confirmLabel}
                    </Button>
                </>
            }
        >
            <div className="ui-confirm">
                <span className="ui-confirm-icon">
                    <Icon name="trash" size={22} />
                </span>
                <div>
                    {description && <p className="ui-confirm-text">{description}</p>}

                    {details.length > 0 && (
                        <dl className="ui-confirm-details">
                            {details.map(([label, value]) => (
                                <div key={label}>
                                    <dt>{label}</dt>
                                    <dd>{value || "-"}</dd>
                                </div>
                            ))}
                        </dl>
                    )}

                    {note && <p className="ui-confirm-note">{note}</p>}
                    <FormAlert>{error}</FormAlert>
                </div>
            </div>
        </Modal>
    );
}

/* ---------- Daftar detail (label : nilai) ---------- */
export function DetailList({ items }) {
    return (
        <dl className="ui-detail-list">
            {items.map(([label, value]) => (
                <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value ?? "-"}</dd>
                </div>
            ))}
        </dl>
    );
}

export function DetailSection({ title, children }) {
    return (
        <section className="ui-detail-section">
            <h3>{title}</h3>
            {children}
        </section>
    );
}
