import { useState } from 'react';
import { useApp } from '@/context/AppContext';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { EventTicket, EventVenue } from '@/types';
import {
    Ticket,
    Plus,
    X,
    Clock,
    CheckCircle,
    XCircle,
    MapPin,
    Building2,
    Globe,
    CalendarDays,
    Send,
    FileText,
    Info,
} from 'lucide-react';
import { cn } from '@/utils/cn';
import { format } from 'date-fns';

// ── Ticket Submission Form Modal ──
function TicketForm({ onSubmit, onCancel }: {
    onSubmit: (data: { eventName: string; purpose: string; timings: string; venue: EventVenue }) => void;
    onCancel: () => void;
}) {
    const [eventName, setEventName] = useState('');
    const [purpose, setPurpose] = useState('');
    const [timings, setTimings] = useState('');
    const [venue, setVenue] = useState<EventVenue>('campus');

    const handleSubmit = () => {
        if (!eventName.trim() || !purpose.trim() || !timings.trim()) return;
        onSubmit({ eventName: eventName.trim(), purpose: purpose.trim(), timings: timings.trim(), venue });
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onCancel} />

            {/* Modal */}
            <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl animate-in zoom-in-95 duration-200">
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-gray-100">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center">
                            <Ticket className="w-5 h-5 text-white" />
                        </div>
                        <div>
                            <h3 className="text-xl font-bold text-gray-900">Submit Event Ticket</h3>
                            <p className="text-xs text-gray-500">Request attendance approval for an event</p>
                        </div>
                    </div>
                    <button onClick={onCancel} className="p-2 rounded-xl hover:bg-gray-100 transition-colors">
                        <X className="w-5 h-5 text-gray-500" />
                    </button>
                </div>

                <div className="p-6 space-y-5">
                    {/* Event Name */}
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                            <CalendarDays className="w-4 h-4 inline mr-1.5 text-purple-500" />
                            Event Name *
                        </label>
                        <input
                            type="text"
                            value={eventName}
                            onChange={e => setEventName(e.target.value)}
                            placeholder="e.g. National Coding Hackathon 2026"
                            className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent focus:bg-white transition-all text-sm"
                            autoFocus
                        />
                    </div>

                    {/* Purpose / How it helps */}
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                            <FileText className="w-4 h-4 inline mr-1.5 text-purple-500" />
                            Purpose / How will this help you? *
                        </label>
                        <textarea
                            value={purpose}
                            onChange={e => setPurpose(e.target.value)}
                            placeholder="e.g. This hackathon will improve my coding skills, help me network with industry professionals, and add to my portfolio..."
                            rows={3}
                            className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent focus:bg-white transition-all text-sm resize-none"
                        />
                    </div>

                    {/* Timings */}
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                            <Clock className="w-4 h-4 inline mr-1.5 text-purple-500" />
                            Timings / Date & Duration *
                        </label>
                        <input
                            type="text"
                            value={timings}
                            onChange={e => setTimings(e.target.value)}
                            placeholder="e.g. March 15-16, 2026 | 9:00 AM to 6:00 PM"
                            className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent focus:bg-white transition-all text-sm"
                        />
                    </div>

                    {/* Venue */}
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                            <MapPin className="w-4 h-4 inline mr-1.5 text-purple-500" />
                            Venue
                        </label>
                        <div className="grid grid-cols-2 gap-3">
                            <button
                                onClick={() => setVenue('campus')}
                                className={cn(
                                    'flex items-center gap-3 p-4 rounded-xl border-2 transition-all text-left',
                                    venue === 'campus'
                                        ? 'border-purple-500 bg-purple-50 shadow-md shadow-purple-100'
                                        : 'border-gray-200 bg-white hover:border-gray-300'
                                )}
                            >
                                <Building2 className={cn('w-5 h-5', venue === 'campus' ? 'text-purple-600' : 'text-gray-400')} />
                                <div>
                                    <p className={cn('font-semibold text-sm', venue === 'campus' ? 'text-purple-800' : 'text-gray-700')}>On Campus</p>
                                    <p className="text-xs text-gray-500">Within university</p>
                                </div>
                            </button>
                            <button
                                onClick={() => setVenue('outside')}
                                className={cn(
                                    'flex items-center gap-3 p-4 rounded-xl border-2 transition-all text-left',
                                    venue === 'outside'
                                        ? 'border-purple-500 bg-purple-50 shadow-md shadow-purple-100'
                                        : 'border-gray-200 bg-white hover:border-gray-300'
                                )}
                            >
                                <Globe className={cn('w-5 h-5', venue === 'outside' ? 'text-purple-600' : 'text-gray-400')} />
                                <div>
                                    <p className={cn('font-semibold text-sm', venue === 'outside' ? 'text-purple-800' : 'text-gray-700')}>Outside Campus</p>
                                    <p className="text-xs text-gray-500">External venue</p>
                                </div>
                            </button>
                        </div>
                    </div>
                </div>

                {/* Actions */}
                <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-100">
                    <Button variant="secondary" onClick={onCancel}>Cancel</Button>
                    <Button
                        variant="gradient"
                        onClick={handleSubmit}
                        disabled={!eventName.trim() || !purpose.trim() || !timings.trim()}
                    >
                        <Send className="w-4 h-4 mr-1.5" />
                        Submit Ticket
                    </Button>
                </div>
            </div>
        </div>
    );
}

// ── Status Badge ──
function StatusBadge({ status }: { status: EventTicket['status'] }) {
    if (status === 'pending') {
        return (
            <Badge variant="warning" pulse>
                <Clock className="w-3 h-3 mr-1" />
                Pending
            </Badge>
        );
    }
    if (status === 'agreed') {
        return (
            <Badge variant="success">
                <CheckCircle className="w-3 h-3 mr-1" />
                Approved
            </Badge>
        );
    }
    return (
        <Badge variant="danger">
            <XCircle className="w-3 h-3 mr-1" />
            Rejected
        </Badge>
    );
}

// ── Ticket Card ──
function TicketCard({ ticket }: { ticket: EventTicket }) {
    const [expanded, setExpanded] = useState(false);

    return (
        <Card
            hover
            className={cn(
                'overflow-hidden transition-all duration-300 cursor-pointer',
                ticket.status === 'agreed' && 'ring-2 ring-emerald-200',
                ticket.status === 'rejected' && 'ring-2 ring-red-200 opacity-80'
            )}
            onClick={() => setExpanded(!expanded)}
        >
            <CardContent className="p-0">
                {/* Ticket Header Strip */}
                <div className={cn(
                    'h-1.5',
                    ticket.status === 'pending' && 'bg-gradient-to-r from-amber-400 to-orange-500',
                    ticket.status === 'agreed' && 'bg-gradient-to-r from-emerald-400 to-green-500',
                    ticket.status === 'rejected' && 'bg-gradient-to-r from-red-400 to-rose-500',
                )} />

                <div className="p-5">
                    <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap mb-1">
                                <h3 className="font-bold text-gray-900 text-lg">{ticket.eventName}</h3>
                                <StatusBadge status={ticket.status} />
                            </div>
                            <div className="flex items-center gap-4 text-sm text-gray-500 mt-2">
                                <span className="flex items-center gap-1">
                                    <Clock className="w-3.5 h-3.5" />
                                    {ticket.timings}
                                </span>
                                <span className="flex items-center gap-1">
                                    {ticket.venue === 'campus' ? <Building2 className="w-3.5 h-3.5" /> : <Globe className="w-3.5 h-3.5" />}
                                    {ticket.venue === 'campus' ? 'On Campus' : 'Outside Campus'}
                                </span>
                            </div>
                        </div>
                        <div className="text-right flex-shrink-0">
                            <p className="text-xs text-gray-400">
                                {format(new Date(ticket.submittedAt), 'MMM dd, yyyy')}
                            </p>
                        </div>
                    </div>

                    {/* Expanded Details */}
                    {expanded && (
                        <div className="mt-4 pt-4 border-t border-gray-100 space-y-3 animate-in fade-in duration-200">
                            <div>
                                <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Purpose / How it helps</p>
                                <p className="text-sm text-gray-700 bg-gray-50 rounded-xl p-3">{ticket.purpose}</p>
                            </div>

                            {ticket.status !== 'pending' && (
                                <div className={cn(
                                    'rounded-xl p-4',
                                    ticket.status === 'agreed' ? 'bg-emerald-50 border border-emerald-200' : 'bg-red-50 border border-red-200'
                                )}>
                                    <div className="flex items-center gap-2 mb-1">
                                        {ticket.status === 'agreed' ? (
                                            <CheckCircle className="w-4 h-4 text-emerald-600" />
                                        ) : (
                                            <XCircle className="w-4 h-4 text-red-600" />
                                        )}
                                        <p className={cn('font-semibold text-sm', ticket.status === 'agreed' ? 'text-emerald-800' : 'text-red-800')}>
                                            {ticket.status === 'agreed' ? '✅ Approved — Your attendance will be considered' : '❌ Rejected — This event was not approved'}
                                        </p>
                                    </div>
                                    {ticket.adminNote && (
                                        <p className={cn('text-xs mt-1', ticket.status === 'agreed' ? 'text-emerald-700' : 'text-red-700')}>
                                            Admin note: {ticket.adminNote}
                                        </p>
                                    )}
                                    {ticket.reviewedAt && (
                                        <p className="text-xs text-gray-500 mt-1">
                                            Reviewed on {format(new Date(ticket.reviewedAt), 'MMM dd, yyyy')}
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}

// ── Main Component ──
export function EventAttendance() {
    const { eventTickets, submitEventTicket, user } = useApp();
    const [showForm, setShowForm] = useState(false);

    // Filter tickets for current student
    const myTickets = eventTickets.filter(t => t.studentId === user?.uid);
    const pendingCount = myTickets.filter(t => t.status === 'pending').length;
    const approvedCount = myTickets.filter(t => t.status === 'agreed').length;
    const rejectedCount = myTickets.filter(t => t.status === 'rejected').length;

    const handleSubmit = async (data: { eventName: string; purpose: string; timings: string; venue: EventVenue }) => {
        await submitEventTicket(data);
        setShowForm(false);
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-purple-200/50">
                            <Ticket className="w-6 h-6 text-white" />
                        </div>
                        Event Attendance
                    </h1>
                    <p className="text-gray-500 mt-2">Request attendance approval for events, workshops, and competitions</p>
                </div>
                <Button variant="gradient" onClick={() => setShowForm(true)}>
                    <Plus className="w-4 h-4 mr-1.5" />
                    New Event Request
                </Button>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-4">
                <Card hover>
                    <CardContent className="py-5 text-center">
                        <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center mx-auto mb-2">
                            <Clock className="w-5 h-5 text-amber-600" />
                        </div>
                        <p className="text-3xl font-bold text-amber-600">{pendingCount}</p>
                        <p className="text-sm text-gray-500 font-medium">Pending</p>
                    </CardContent>
                </Card>
                <Card hover>
                    <CardContent className="py-5 text-center">
                        <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center mx-auto mb-2">
                            <CheckCircle className="w-5 h-5 text-emerald-600" />
                        </div>
                        <p className="text-3xl font-bold text-emerald-600">{approvedCount}</p>
                        <p className="text-sm text-gray-500 font-medium">Approved</p>
                    </CardContent>
                </Card>
                <Card hover>
                    <CardContent className="py-5 text-center">
                        <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center mx-auto mb-2">
                            <XCircle className="w-5 h-5 text-red-600" />
                        </div>
                        <p className="text-3xl font-bold text-red-600">{rejectedCount}</p>
                        <p className="text-sm text-gray-500 font-medium">Rejected</p>
                    </CardContent>
                </Card>
            </div>

            {/* Ticket List */}
            {myTickets.length === 0 ? (
                <Card>
                    <CardContent className="py-16 text-center">
                        <Ticket className="w-16 h-16 mx-auto text-gray-200 mb-4" />
                        <h3 className="text-lg font-bold text-gray-700">No event tickets yet</h3>
                        <p className="text-sm text-gray-500 mt-2">
                            Click <strong>"New Event Request"</strong> to submit your first event attendance request.
                        </p>
                        <Button variant="gradient" className="mt-4" onClick={() => setShowForm(true)}>
                            <Plus className="w-4 h-4 mr-1.5" />
                            Submit First Request
                        </Button>
                    </CardContent>
                </Card>
            ) : (
                <div className="space-y-4">
                    <h2 className="text-lg font-bold text-gray-900">Your Event Tickets</h2>
                    {myTickets.map((ticket, idx) => (
                        <div key={ticket.id} className="animate-in fade-in" style={{ animationDelay: `${idx * 50}ms` }}>
                            <TicketCard ticket={ticket} />
                        </div>
                    ))}
                </div>
            )}

            {/* Info Box */}
            <Card>
                <CardContent className="p-5">
                    <div className="flex items-start gap-3">
                        <Info className="w-5 h-5 text-purple-500 flex-shrink-0 mt-0.5" />
                        <div className="text-sm text-gray-600">
                            <p className="font-semibold text-gray-800 mb-1">How Event Attendance Works</p>
                            <ul className="list-disc ml-4 space-y-1">
                                <li>Click <strong>"New Event Request"</strong> to submit a ticket for any event, competition, or workshop.</li>
                                <li>Provide the event name, purpose, timings, and whether it's on campus or outside.</li>
                                <li>Your request goes to the <strong>admin</strong> for review.</li>
                                <li>If <strong>approved ✅</strong>, your attendance for those classes will be considered.</li>
                                <li>If <strong>rejected ❌</strong>, you should attend your regular classes instead.</li>
                                <li>Click on a ticket to expand and see details + admin response.</li>
                            </ul>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Form Modal */}
            {showForm && (
                <TicketForm
                    onSubmit={handleSubmit}
                    onCancel={() => setShowForm(false)}
                />
            )}
        </div>
    );
}
