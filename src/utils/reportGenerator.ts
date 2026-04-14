import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { StudentProfile, Subject, Mark } from '@/types';
import { getAllSubjectsWithStatus, calculateCurrentCGPA } from '@/utils/features';

interface AttendanceRecord {
    subjectId: string;
    totalClasses: number;
    attendedClasses: number;
    totalLabs: number;
    attendedLabs: number;
}

const quotes = [
    { text: "Success is not final, failure is not fatal: it is the courage to continue that counts.", author: "Winston Churchill" },
    { text: "The beautiful thing about learning is that nobody can take it away from you.", author: "B.B. King" },
    { text: "Education is the most powerful weapon which you can use to change the world.", author: "Nelson Mandela" },
    { text: "The expert in anything was once a beginner.", author: "Helen Hayes" },
    { text: "Believe you can and you're halfway there.", author: "Theodore Roosevelt" },
    { text: "It does not matter how slowly you go as long as you do not stop.", author: "Confucius" },
    { text: "The only way to do great work is to love what you do.", author: "Steve Jobs" },
    { text: "Push yourself, because no one else is going to do it for you.", author: "Unknown" },
    { text: "Great things never come from comfort zones.", author: "Unknown" },
    { text: "Don't watch the clock; do what it does. Keep going.", author: "Sam Levenson" },
];

export function generateSemesterReport(
    profile: StudentProfile,
    subjects: Subject[],
    marks: Mark[],
) {
    const doc = new jsPDF('p', 'mm', 'a4');
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const m = 20; // margin
    const contentWidth = pageWidth - m * 2;
    let y = m;

    // Load attendance
    let attendance: AttendanceRecord[] = [];
    try {
        const saved = localStorage.getItem('academiflow_attendance');
        if (saved) attendance = JSON.parse(saved);
    } catch { /* ignore */ }

    const allSubjects = getAllSubjectsWithStatus(subjects, marks);
    const cgpa = calculateCurrentCGPA(subjects, marks);
    const weak = allSubjects.filter(s => s.status === 'critical' || s.status === 'weak');
    const strong = allSubjects.filter(s => s.status === 'ok');
    const quote = quotes[Math.floor(Math.random() * quotes.length)];

    // ── Helper: add line of text ──
    const BLACK: [number, number, number] = [0, 0, 0];
    const GRAY: [number, number, number] = [80, 80, 80];

    function heading(text: string) {
        if (y > pageHeight - 30) { doc.addPage(); y = m; }
        y += 4;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(13);
        doc.setTextColor(...BLACK);
        doc.text(text, m, y);
        y += 2;
        doc.setLineWidth(0.4);
        doc.setDrawColor(0, 0, 0);
        doc.line(m, y, pageWidth - m, y);
        y += 6;
    }

    function label(lbl: string, val: string) {
        if (y > pageHeight - 20) { doc.addPage(); y = m; }
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.setTextColor(...BLACK);
        doc.text(lbl + ':', m, y);
        doc.setFont('helvetica', 'normal');
        doc.text(val, m + doc.getTextWidth(lbl + ':  '), y);
        y += 6;
    }

    function paragraph(text: string) {
        if (y > pageHeight - 20) { doc.addPage(); y = m; }
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10);
        doc.setTextColor(...GRAY);
        const lines = doc.splitTextToSize(text, contentWidth);
        doc.text(lines, m, y);
        y += lines.length * 5 + 2;
    }

    function spacer(n = 4) { y += n; }

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    // TITLE
    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.setTextColor(...BLACK);
    doc.text('Semester Academic Report', pageWidth / 2, y, { align: 'center' });
    y += 6;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(...GRAY);
    doc.text('AcademiFlow — Student Academic Portal', pageWidth / 2, y, { align: 'center' });
    y += 5;

    const dateStr = new Date().toLocaleDateString('en-IN', {
        year: 'numeric', month: 'long', day: 'numeric',
    });
    doc.text('Generated on ' + dateStr, pageWidth / 2, y, { align: 'center' });
    y += 4;
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(0.3);
    doc.line(m, y, pageWidth - m, y);
    y += 8;

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    // 1. STUDENT DETAILS
    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

    heading('1. Student Details');
    label('Name', profile.name);
    label('Email', profile.email);
    label('Branch', profile.branch);
    label('Semester', String(profile.semester));

    spacer(4);

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    // 2. GPA SUMMARY
    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

    heading('2. GPA Summary');
    label('Current CGPA', cgpa.toFixed(2));
    label('Last Semester GPA', profile.lastSemesterGPA.toFixed(2));
    label('CGPA Goal', profile.cgpaGoal.toFixed(2));
    label('Total Subjects', String(subjects.length));

    spacer(4);

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    // 3. SUBJECT PERFORMANCE
    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

    heading('3. Subject Performance');

    if (subjects.length > 0) {
        const rows = allSubjects.map(s => {
            const sm = marks.filter(mk => mk.subjectId === s.id);
            const scored = sm.reduce((a, mk) => a + mk.score, 0);
            const maxSoFar = sm.reduce((a, mk) => a + mk.maxScore, 0);
            return [
                s.name,
                s.code,
                String(s.credits),
                maxSoFar > 0 ? `${scored} / ${maxSoFar}` : '-',
                s.currentPercent + '%',
                s.status === 'critical' ? 'Critical' : s.status === 'weak' ? 'Weak' : 'On Track',
            ];
        });

        autoTable(doc, {
            startY: y,
            head: [['Subject', 'Code', 'Credits', 'Scored', '%', 'Status']],
            body: rows,
            margin: { left: m, right: m },
            styles: { fontSize: 9, cellPadding: 3, textColor: [0, 0, 0], lineColor: [0, 0, 0], lineWidth: 0.2 },
            headStyles: { fillColor: [255, 255, 255], textColor: [0, 0, 0], fontStyle: 'bold', lineWidth: 0.3 },
            bodyStyles: { fillColor: [255, 255, 255] },
            alternateRowStyles: { fillColor: [255, 255, 255] },
            columnStyles: { 4: { halign: 'center' }, 5: { halign: 'center' } },
        });

        y = (doc as any).lastAutoTable.finalY + 8;
    } else {
        paragraph('No subjects added yet.');
        spacer();
    }

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    // 4. ATTENDANCE REPORT
    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

    heading('4. Attendance Report');

    if (attendance.length > 0 && subjects.length > 0) {
        const rows = attendance.map(a => {
            const subj = subjects.find(s => s.id === a.subjectId);
            const total = a.totalClasses + a.totalLabs;
            const attended = a.attendedClasses + a.attendedLabs;
            const pct = total > 0 ? Math.round((attended / total) * 100) : 0;
            return [
                subj?.name || 'Unknown',
                `${a.attendedClasses} / ${a.totalClasses}`,
                `${a.attendedLabs} / ${a.totalLabs}`,
                `${attended} / ${total}`,
                pct + '%',
                pct >= 75 ? 'Safe' : pct >= 60 ? 'Warning' : 'Low',
            ];
        });

        autoTable(doc, {
            startY: y,
            head: [['Subject', 'Classes', 'Labs', 'Total', '%', 'Status']],
            body: rows,
            margin: { left: m, right: m },
            styles: { fontSize: 9, cellPadding: 3, textColor: [0, 0, 0], lineColor: [0, 0, 0], lineWidth: 0.2 },
            headStyles: { fillColor: [255, 255, 255], textColor: [0, 0, 0], fontStyle: 'bold', lineWidth: 0.3 },
            bodyStyles: { fillColor: [255, 255, 255] },
            alternateRowStyles: { fillColor: [255, 255, 255] },
            columnStyles: { 4: { halign: 'center' }, 5: { halign: 'center' } },
        });

        y = (doc as any).lastAutoTable.finalY + 8;
    } else {
        paragraph('No attendance data recorded yet.');
        spacer();
    }

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    // 5. STRONG SUBJECTS
    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

    heading('5. Strong Subjects');

    if (strong.length > 0) {
        strong.forEach((s, idx) => {
            if (y > pageHeight - 20) { doc.addPage(); y = m; }
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(10);
            doc.setTextColor(...BLACK);
            doc.text(`${idx + 1}. ${s.name} — ${s.currentPercent}% (On Track)`, m + 4, y);
            y += 6;
        });
    } else {
        paragraph('No strong subjects identified yet. Add marks in the CGPA Simulator.');
    }

    spacer(4);

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    // 6. WEAK SUBJECTS
    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

    heading('6. Weak Subjects');

    if (weak.length > 0) {
        weak.forEach((s, idx) => {
            if (y > pageHeight - 20) { doc.addPage(); y = m; }
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(10);
            doc.setTextColor(...BLACK);
            const status = s.status === 'critical' ? 'Critical' : 'Weak';
            doc.text(
                `${idx + 1}. ${s.name} — ${s.currentPercent}% [${status}] (Need ${s.minimumNeeded}/${s.remainingMax} in remaining assessments)`,
                m + 4, y,
            );
            y += 6;
        });
    } else {
        paragraph('All subjects are on track. Keep up the good work.');
    }

    spacer(6);

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    // 7. MOTIVATIONAL QUOTE
    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

    if (y > pageHeight - 40) { doc.addPage(); y = m; }

    heading('7. A Word of Encouragement');

    doc.setFont('helvetica', 'italic');
    doc.setFontSize(11);
    doc.setTextColor(...BLACK);
    const splitQ = doc.splitTextToSize(`"${quote.text}"`, contentWidth - 10);
    doc.text(splitQ, m + 4, y);
    y += splitQ.length * 5.5 + 3;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(...GRAY);
    doc.text(`— ${quote.author}`, m + 4, y);
    y += 10;

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    // FOOTER on every page
    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

    const total = doc.getNumberOfPages();
    for (let p = 1; p <= total; p++) {
        doc.setPage(p);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(120, 120, 120);
        doc.text('AcademiFlow — Semester Academic Report', m, pageHeight - 10);
        doc.text(`Page ${p} of ${total}`, pageWidth - m, pageHeight - 10, { align: 'right' });
    }

    // ── Save ──
    const name = profile.name.replace(/\s+/g, '_');
    doc.save(`AcademiFlow_Report_${name}_Sem${profile.semester}.pdf`);
}
