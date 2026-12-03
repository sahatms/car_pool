import { useState } from "react";
import { approveAdminBooking, cancelAdminBooking } from "../../services/api";
import { formatDateTime, getAdminBookingStatusLabel } from "../../utils/bookingStatus";
import { BOOKING_STATUS_TONES } from "../../utils/format";
import {
    Button,
    DetailList,
    DetailSection,
    Field,
    FormAlert,
    Modal,
    StatusBadge,
} from "../common/ui";

/**
 * Detail booking admin yang dipakai bersama oleh Dashboard dan
 * Manajemen Booking: Informasi Booking, Data Pemohon, Data Kendaraan,
 * Jadwal Peminjaman. Tombol Setujui/Batalkan tampil bila onUpdated diberikan.
 */
export default function BookingDetailModal({ booking, onClose, onUpdated }) {
    const [mode, setMode] = useState(null); // "approve" | "cancel" | null
    const [documentReceived, setDocumentReceived] = useState(false);
    const [reason, setReason] = useState("");
    const [processing, setProcessing] = useState(false);
    const [error, setError] = useState("");

    if (!booking) return null;

    const usage = booking.vehicle_usage || booking.vehicleUsage;
    const canAct = typeof onUpdated === "function";
    const canApprove = canAct && booking.status === "pending";
    const canCancel = canAct && ["pending", "approved"].includes(booking.status) && !usage;

    async function submit() {
        try {
            setProcessing(true);
            setError("");

            const result =
                mode === "approve"
                    ? await approveAdminBooking(booking.id, { document_received: documentReceived })
                    : await cancelAdminBooking(booking.id, { cancellation_reason: reason || null });

            setMode(null);
            onUpdated(result.data, result.message);
        } catch (err) {
            setError(err.message);
        } finally {
            setProcessing(false);
        }
    }

    function back() {
        setMode(null);
        setError("");
    }

    let footer;

    if (mode === "approve") {
        footer = (
            <>
                <Button variant="secondary" onClick={back} disabled={processing}>Kembali</Button>
                <Button variant="success" icon="check" onClick={submit} disabled={processing || !documentReceived}>
                    {processing ? "Memproses..." : "Konfirmasi Setujui"}
                </Button>
            </>
        );
    } else if (mode === "cancel") {
        footer = (
            <>
                <Button variant="secondary" onClick={back} disabled={processing}>Kembali</Button>
                <Button variant="danger" onClick={submit} disabled={processing}>
                    {processing ? "Memproses..." : "Konfirmasi Batalkan"}
                </Button>
            </>
        );
    } else {
        footer = (
            <>
                <Button variant="secondary" onClick={onClose}>Tutup</Button>
                {canCancel && (
                    <Button variant="secondary" className="ui-btn--danger-outline" onClick={() => setMode("cancel")}>
                        Batalkan Booking
                    </Button>
                )}
                {canApprove && (
                    <Button variant="success" icon="check" onClick={() => setMode("approve")}>
                        Setujui
                    </Button>
                )}
            </>
        );
    }

    return (
        <Modal
            title="Detail Booking"
            subtitle={booking.booking_code}
            onClose={onClose}
            busy={processing}
            size="lg"
            footer={footer}
        >
            {mode === "approve" && (
                <label className="ui-check ui-check--spaced">
                    <input
                        type="checkbox"
                        checked={documentReceived}
                        onChange={(e) => setDocumentReceived(e.target.checked)}
                    />
                    <span>
                        Dokumen Model C yang sudah ditandatangani telah diterima.
                        <small>Booking disetujui hanya setelah dokumen fisik diserahkan.</small>
                    </span>
                </label>
            )}

            {mode === "cancel" && (
                <div className="ui-check--spaced">
                    <Field label="Alasan pembatalan" hint="Opsional. Alasan ini terlihat oleh pemohon di Riwayat Booking.">
                        <textarea
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            placeholder="Contoh: data pemohon salah, kegiatan dibatalkan"
                        />
                    </Field>
                </div>
            )}

            <FormAlert>{error}</FormAlert>

            <DetailSection title="Informasi Booking">
                <DetailList
                    items={[
                        ["Kode booking", <span key="c" className="ui-code">{booking.booking_code}</span>],
                        [
                            "Status",
                            <StatusBadge key="s" tone={BOOKING_STATUS_TONES[booking.status]}>
                                {getAdminBookingStatusLabel(booking.status)}
                            </StatusBadge>,
                        ],
                        ["Tujuan", booking.destination],
                        ["Keperluan", booking.purpose],
                        ["Diajukan", formatDateTime(booking.created_at)],
                        ...(booking.approved_at
                            ? [[
                                "Disetujui",
                                `${formatDateTime(booking.approved_at)}${booking.approved_by?.name ? ` oleh ${booking.approved_by.name}` : ""}`,
                            ]]
                            : []),
                        ...(booking.cancelled_at
                            ? [
                                [
                                    "Dibatalkan",
                                    `${formatDateTime(booking.cancelled_at)}${booking.cancelled_by?.name ? ` oleh ${booking.cancelled_by.name}` : ""}`,
                                ],
                                ["Alasan pembatalan", booking.cancellation_reason || "-"],
                            ]
                            : []),
                    ]}
                />
            </DetailSection>

            <DetailSection title="Data Pemohon">
                <DetailList
                    items={[
                        ["Nama", booking.borrower?.full_name || "-"],
                        ["NIP", booking.borrower?.employee_number || "-"],
                        ["Bagian", booking.borrower?.department || "-"],
                        ["No. telepon", booking.borrower?.phone_number || "-"],
                    ]}
                />
            </DetailSection>

            <DetailSection title="Data Kendaraan">
                <DetailList
                    items={[
                        ["Merek", booking.vehicle?.brand || "-"],
                        ["Nomor polisi", booking.vehicle?.license_plate || "-"],
                    ]}
                />
            </DetailSection>

            <DetailSection title="Jadwal Peminjaman">
                <DetailList
                    items={[
                        ["Mulai", formatDateTime(booking.start_datetime)],
                        ["Selesai", formatDateTime(booking.end_datetime)],
                        ["Jumlah penumpang", booking.passenger_count ?? "-"],
                        ["Nama pengemudi", booking.driver_name || "-"],
                    ]}
                />
            </DetailSection>
        </Modal>
    );
}
