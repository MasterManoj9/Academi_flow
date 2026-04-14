import { useState, useMemo } from 'react';
import { useApp } from '@/context/AppContext';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import {
  Briefcase,
  ExternalLink,
  Clock,
  GraduationCap,
  Building2,
  Calendar,
  Filter,
  Check,
  X,
  Lock
} from 'lucide-react';
import { filterEligibleOpportunities, getDaysUntilDeadline } from '@/utils/features';
import { EligibleOpportunity } from '@/types';
import { format } from 'date-fns';
import { cn } from '@/utils/cn';

export function Opportunities() {
  const { opportunities, studentProfile } = useApp();
  const [showEligibleOnly, setShowEligibleOnly] = useState(false);

  // Feature 6: Auto-filter by eligibility
  const opportunitiesWithEligibility = useMemo(() =>
    filterEligibleOpportunities(opportunities, studentProfile),
    [opportunities, studentProfile]
  );

  const displayedOpportunities = useMemo(() => {
    if (showEligibleOnly) {
      return opportunitiesWithEligibility.filter(opp => opp.isEligible);
    }
    return opportunitiesWithEligibility;
  }, [opportunitiesWithEligibility, showEligibleOnly]);

  const eligibleCount = opportunitiesWithEligibility.filter(o => o.isEligible).length;

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'internship': return 'bg-blue-100 text-blue-800';
      case 'placement': return 'bg-green-100 text-green-800';
      case 'scholarship': return 'bg-red-100 text-[#6b1414]';
      case 'competition': return 'bg-orange-100 text-orange-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const OpportunityCard = ({ opportunity }: { opportunity: EligibleOpportunity }) => {
    const daysUntil = getDaysUntilDeadline(opportunity.deadline);
    const isUrgent = daysUntil <= 3 && daysUntil > 0;
    const isExpired = daysUntil <= 0;

    // CGPA-only eligibility check (for the apply button)
    const cgpaMatch = studentProfile.currentCGPA >= opportunity.eligibilityCGPA;

    return (
      <Card className={cn(
        'transition-all',
        isExpired && 'opacity-50'
      )}>
        <CardContent className="p-5">
          <div className="flex flex-col gap-4">
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap mb-2">
                  <span className={cn('px-2 py-1 rounded-full text-xs font-medium', getTypeColor(opportunity.type))}>
                    {opportunity.type.charAt(0).toUpperCase() + opportunity.type.slice(1)}
                  </span>
                  {opportunity.isEligible ? (
                    <Badge variant="success" className="flex items-center gap-1">
                      <Check className="w-3 h-3" /> Eligible
                    </Badge>
                  ) : (
                    <Badge variant="danger" className="flex items-center gap-1">
                      <X className="w-3 h-3" /> {opportunity.ineligibleReason}
                    </Badge>
                  )}
                </div>
                <h3 className="font-semibold text-gray-900 text-lg">{opportunity.title}</h3>
                <div className="flex items-center gap-2 text-sm text-gray-500 mt-1">
                  <Building2 className="w-4 h-4" />
                  {opportunity.company}
                </div>
              </div>
            </div>

            {/* Description */}
            {opportunity.description && (
              <p className="text-sm text-gray-600">{opportunity.description}</p>
            )}

            {/* Requirements */}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
              <div className="flex items-center gap-2 text-gray-600">
                <GraduationCap className="w-4 h-4 text-red-500" />
                <span>Min CGPA: <strong className={cn(cgpaMatch ? 'text-emerald-600' : 'text-red-600')}>{opportunity.eligibilityCGPA}</strong></span>
              </div>
              <div className="flex items-center gap-2 text-gray-600">
                <Briefcase className="w-4 h-4 text-red-500" />
                <span>
                  {opportunity.eligibleBranches.length === 0
                    ? 'All branches'
                    : opportunity.eligibleBranches.slice(0, 2).join(', ')
                  }
                  {opportunity.eligibleBranches.length > 2 && ` +${opportunity.eligibleBranches.length - 2}`}
                </span>
              </div>
              <div className="flex items-center gap-2 text-gray-600">
                <Calendar className="w-4 h-4 text-red-500" />
                <span>Sem: {opportunity.eligibleSemesters.length === 0 ? 'All' : opportunity.eligibleSemesters.join(', ')}</span>
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between pt-3 border-t border-gray-100">
              <div className={cn(
                'flex items-center gap-1 text-sm',
                isUrgent ? 'text-red-600 font-semibold' : 'text-gray-500'
              )}>
                <Clock className="w-4 h-4" />
                {isExpired ? (
                  <span>Deadline passed</span>
                ) : isUrgent ? (
                  <span>⚠️ Only {daysUntil} day{daysUntil > 1 ? 's' : ''} left!</span>
                ) : (
                  <span>Deadline: {format(new Date(opportunity.deadline), 'MMM dd, yyyy')}</span>
                )}
              </div>
              {opportunity.isEligible ? (
                <Button
                  size="sm"
                  variant="primary"
                  disabled={isExpired}
                  onClick={() => window.open(opportunity.applicationLink, '_blank')}
                >
                  <ExternalLink className="w-4 h-4 mr-1" />
                  Apply Now
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="secondary"
                  disabled
                  className="opacity-60"
                >
                  <Lock className="w-4 h-4 mr-1" />
                  {!cgpaMatch ? `Need ${opportunity.eligibilityCGPA} CGPA` : 'Not Eligible'}
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Briefcase className="w-7 h-7 text-[#8B1A1A]" />
            Opportunities
          </h1>
          <p className="text-gray-500 mt-1">
            Browse all opportunities • Apply to ones matching your CGPA
          </p>
        </div>

        {/* Toggle for showing eligible only */}
        <div className="flex items-center gap-3">
          <span className="text-sm text-gray-600">
            {eligibleCount} of {opportunities.length} eligible
          </span>
          <button
            onClick={() => setShowEligibleOnly(!showEligibleOnly)}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-lg border transition-colors',
              showEligibleOnly
                ? 'bg-red-50 border-red-200 text-[#7a1717]'
                : 'bg-gray-50 border-gray-200 text-gray-600'
            )}
          >
            <Filter className="w-4 h-4" />
            {showEligibleOnly ? 'Eligible Only' : 'Show All'}
          </button>
        </div>
      </div>

      {/* Your Profile Summary */}
      <Card className="bg-gradient-to-r from-red-50 to-red-50 border-red-200">
        <CardContent className="py-4">
          <div className="flex flex-wrap items-center gap-4 text-sm">
            <span className="font-medium text-gray-700">Your Profile:</span>
            <Badge variant="info" className="text-sm">
              <GraduationCap className="w-3 h-3 mr-1" />
              CGPA: {studentProfile.currentCGPA}
            </Badge>
            <Badge variant="info" className="text-sm">
              <Briefcase className="w-3 h-3 mr-1" />
              {studentProfile.branch}
            </Badge>
            <Badge variant="info" className="text-sm">
              <Calendar className="w-3 h-3 mr-1" />
              Semester {studentProfile.semester}
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Opportunities List */}
      {displayedOpportunities.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Briefcase className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <h3 className="font-medium text-gray-600">
              {opportunities.length === 0
                ? 'No opportunities posted yet'
                : showEligibleOnly
                  ? 'No eligible opportunities found'
                  : 'No opportunities to display'
              }
            </h3>
            <p className="text-sm text-gray-500 mt-1">
              {opportunities.length === 0
                ? 'Check back later for new opportunities from your admin'
                : showEligibleOnly
                  ? 'Try showing all opportunities to see what you can work towards'
                  : 'Check back later for new opportunities'}
            </p>
            {showEligibleOnly && opportunities.length > 0 && (
              <Button
                variant="secondary"
                className="mt-4"
                onClick={() => setShowEligibleOnly(false)}
              >
                Show All Opportunities
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {displayedOpportunities.map(opportunity => (
            <OpportunityCard key={opportunity.id} opportunity={opportunity} />
          ))}
        </div>
      )}
    </div>
  );
}
