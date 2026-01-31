import  React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sidebar } from '../components/common/Sidebar';
import { TopBar } from '../components/common/TopBar';
import { FileText, Clock, CheckCircle2, Plus, TrendingUp } from 'lucide-react';
import { getData } from '../utils/apiUtils';
import analyticsService from '../services/analyticsService';
import issueService from '../services/issueService';
import socketService from '../utils/socketService';
import { toast } from '../utils/toast';

export const AdminDashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [recentIssues, setRecentIssues] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
    
    // Connect to socket for real-time updates
    if (!socketService.isConnected()) {
      socketService.connect();
    }

    // Listen for real-time issue updates
    const handleNewIssue = (data) => {
      console.log('New issue received:', data);
      fetchDashboardData(); // Refresh data
    };

    socketService.on('new_issue', handleNewIssue);

    return () => {
      socketService.off('new_issue', handleNewIssue);
    };
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);

      // Fetch dashboard stats
      const statsResponse = await analyticsService.getDashboardStats();
      
      if (statsResponse.success) {
        setStats(statsResponse.data);
      } else {
        console.error('Failed to fetch stats:', statsResponse.message);
        // Set default stats to prevent UI crash
        setStats({
          total: 0,
          open: 0,
          resolved: 0,
          emergency: 0,
          resolutionRate: 0
        });
      }

      // Fetch recent issues
      const issuesResponse = await issueService.getIssues({
        page: 1,
        limit: 5,
        sortBy: 'reportedAt',
        sortOrder: 'desc'
      });

      if (issuesResponse.success) {
        setRecentIssues(issuesResponse.data.issues || issuesResponse.data || []);
      } else {
        console.error('Failed to fetch issues:', issuesResponse.message);
        setRecentIssues([]);
      }

    } catch (error) {
      console.error('Dashboard fetch error:', error);
      toast.error('Failed to load dashboard data');
      setStats({
        total: 0,
        open: 0,
        resolved: 0,
        emergency: 0,
        resolutionRate: 0
      });
      setRecentIssues([]);
    } finally {
      setLoading(false);
    }
  };

  const getCategoryIcon = (category) => {
    const icons = {
      PLUMBING: '🚰',
      ELECTRICAL: '⚡',
      FURNITURE: '🪑',
      INTERNET: '📡',
      CLEANLINESS: '🧹',
      MAINTENANCE: '🔧',
      MESS_FOOD: '🍽️',
      SECURITY: '🔒',
      MEDICAL: '⚕️',
      OTHER: '📋',
    };
    return icons[category?.toUpperCase()] || '📋';
  };

  const getPriorityColor = (priority) => {
    const colors = {
      EMERGENCY: 'bg-red-100 text-red-700',
      HIGH: 'bg-orange-100 text-orange-700',
      MEDIUM: 'bg-yellow-100 text-yellow-700',
      LOW: 'bg-green-100 text-green-700',
    };
    return colors[priority?.toUpperCase()] || colors.MEDIUM;
  };

  const getStatusColor = (status) => {
    const colors = {
      REPORTED: 'bg-yellow-100 text-yellow-700',
      ASSIGNED: 'bg-blue-100 text-blue-700',
      IN_PROGRESS: 'bg-purple-100 text-purple-700',
      RESOLVED: 'bg-green-100 text-green-700',
      CLOSED: 'bg-gray-100 text-gray-700',
    };
    return colors[status?.toUpperCase()] || colors.REPORTED;
  };

  const getTimeAgo = (date) => {
    if (!date) return 'Unknown';
    const now = new Date();
    const past = new Date(date);
    const diffMs = now - past;
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffHours < 1) return 'Just now';
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays === 1) return '1d ago';
    return `${diffDays}d ago`;
  };

  const handleIssueClick = (issueId) => {
    navigate(`/admin/issues/${issueId}`);
  };

  if (loading) {
    return (
      <div className="flex h-screen bg-gray-50 dark:bg-gray-900">
        <Sidebar />
        <div className="flex-1 ml-64">
          <TopBar />
          <div className="p-8">
            <div className="animate-pulse space-y-6">
              <div className="h-10 bg-gray-200 dark:bg-gray-700 rounded w-1/3"></div>
              <div className="grid grid-cols-3 gap-6">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-32 bg-gray-200 dark:bg-gray-700 rounded-xl"></div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const weeklyIncrease = stats?.trend || 2;

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-900">
      {/* Sidebar */}
      <Sidebar />

      {/* Main Content */}
      <div className="flex-1 ml-64 overflow-auto">
        {/* Top Bar */}
        <TopBar
          title="Good Morning! 👋"
          subtitle="Here's what's happening in your hostel today."
        />

        {/* Dashboard Content */}
        <div className="p-8">
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            {/* Total Issues Card */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700 hover:shadow-lg transition-all">
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900 rounded-xl flex items-center justify-center">
                  <FileText className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                </div>
                <span className="text-sm font-semibold text-green-600 dark:text-green-400 flex items-center gap-1">
                  <TrendingUp className="w-4 h-4" />
                  +{weeklyIncrease} this week
                </span>
              </div>
              <p className="text-gray-600 dark:text-gray-400 text-sm mb-1">Total Issues</p>
              <h3 className="text-4xl font-bold text-gray-900 dark:text-white">{stats?.total || 0}</h3>
            </div>

            {/* Pending Card */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700 hover:shadow-lg transition-all">
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 bg-orange-100 dark:bg-orange-900 rounded-xl flex items-center justify-center">
                  <Clock className="w-6 h-6 text-orange-600 dark:text-orange-400" />
                </div>
                <span className="text-sm font-semibold text-red-600 dark:text-red-400 flex items-center gap-1">
                  📉 Needs attention
                </span>
              </div>
              <p className="text-gray-600 dark:text-gray-400 text-sm mb-1">Pending</p>
              <h3 className="text-4xl font-bold text-gray-900 dark:text-white">{stats?.open || 0}</h3>
            </div>

            {/* Resolved Card */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700 hover:shadow-lg transition-all">
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 bg-green-100 dark:bg-green-900 rounded-xl flex items-center justify-center">
                  <CheckCircle2 className="w-6 h-6 text-green-600 dark:text-green-400" />
                </div>
                <span className="text-sm font-semibold text-green-600 dark:text-green-400 flex items-center gap-1">
                  📈 {stats?.resolutionRate || 0}% success
                </span>
              </div>
              <p className="text-gray-600 dark:text-gray-400 text-sm mb-1">Resolved</p>
              <h3 className="text-4xl font-bold text-gray-900 dark:text-white">{stats?.resolved || 0}</h3>
            </div>
          </div>

          {/* Recent Issues */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">Recent Issues</h2>
                <button 
                  onClick={() => navigate('/admin/issues')}
                  className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-semibold text-sm"
                >
                  View All
                </button>
              </div>

              <div className="space-y-4">
                {recentIssues.length === 0 ? (
                  <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-12 text-center">
                    <FileText className="w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
                    <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">No Issues Yet</h3>
                    <p className="text-gray-600 dark:text-gray-400">Issues will appear here once reported.</p>
                  </div>
                ) : (
                  recentIssues.map((issue) => (
                    <div
                      key={issue._id || issue.id}
                      onClick={() => handleIssueClick(issue._id || issue.id)}
                      className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700 hover:shadow-lg transition-all cursor-pointer group"
                    >
                      <div className="flex items-start gap-4">
                        <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900 rounded-xl flex items-center justify-center text-2xl flex-shrink-0">
                          {getCategoryIcon(issue.category)}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-4 mb-2">
                            <h3 className="font-semibold text-gray-900 dark:text-white text-base group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                              {issue.title}
                            </h3>
                            <span className="text-sm text-gray-500 dark:text-gray-400 flex items-center gap-1 flex-shrink-0">
                              <Clock className="w-4 h-4" />
                              {getTimeAgo(issue.reportedAt || issue.createdAt)}
                            </span>
                          </div>

                          <div className="flex items-center gap-3 flex-wrap">
                            <span className="text-sm text-gray-600 dark:text-gray-400">
                              #{(issue._id || issue.id).slice(-6)}
                            </span>
                            <span className="text-gray-300 dark:text-gray-600">•</span>
                            <span className="text-sm text-blue-600 dark:text-blue-400 capitalize">
                              {issue.category?.replace('_', ' ')}
                            </span>
                            <span className="text-gray-300 dark:text-gray-600">•</span>
                            <span className={`text-xs px-3 py-1 rounded-full font-medium ${getPriorityColor(issue.priority)}`}>
                              {issue.priority}
                            </span>
                          </div>
                        </div>

                        <div className="flex-shrink-0">
                          <span className={`text-xs px-4 py-2 rounded-lg font-semibold ${getStatusColor(issue.status)}`}>
                            {issue.status?.replace('_', ' ')}
                          </span>
                        </div>

                        <div className="flex-shrink-0">
                          <svg className="w-5 h-5 text-gray-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Quick Actions */}
            <div>
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6">Quick Actions</h2>

              <div className="space-y-4">
                <button 
                  onClick={() => navigate('/admin/issues')}
                  className="w-full bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4 hover:shadow-lg transition-all text-left"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center">
                      <FileText className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900 dark:text-white">View All Issues</h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Manage reported issues</p>
                    </div>
                  </div>
                </button>

                <button 
                  onClick={() => navigate('/admin/analytics')}
                  className="w-full bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4 hover:shadow-lg transition-all text-left"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-purple-100 dark:bg-purple-900 rounded-lg flex items-center justify-center">
                      <TrendingUp className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900 dark:text-white">View Analytics</h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Insights & trends</p>
                    </div>
                  </div>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Floating Action Button */}
      <button 
        onClick={() => navigate('/admin/issues/new')}
        className="fixed bottom-8 right-8 w-14 h-14 bg-blue-600 hover:bg-blue-700 text-white rounded-full shadow-lg flex items-center justify-center transition-all hover:scale-110"
      >
        <Plus className="w-6 h-6" />
      </button>
    </div>
  );
};