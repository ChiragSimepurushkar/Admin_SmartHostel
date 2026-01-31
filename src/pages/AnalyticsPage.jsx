import React, { useState, useEffect } from 'react';
import { Sidebar } from '../components/common/Sidebar';
import { TopBar } from '../components/common/TopBar';
import { Calendar, Download, Filter, TrendingUp, TrendingDown, Brain, Zap } from 'lucide-react';
import { CategoryChart } from '../components/charts/CategoryChart';
import { TrendChart } from '../components/charts/TrendChart';
import { PieChart } from '../components/charts/PieChart';
import analyticsService from '../services/analyticsService';
import { exportToExcel, getDateRangePresets } from '../utils/dataUtils';
import { toast } from '../utils/toast';

export const AnalyticsPage = () => {
  const [dateRange, setDateRange] = useState('last30Days');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mlInsights, setMlInsights] = useState(null);
  
  const datePresets = getDateRangePresets();

  useEffect(() => {
    fetchAnalyticsData();
  }, [dateRange, selectedCategory]);

  const fetchAnalyticsData = async () => {
    try {
      setLoading(true);

      // Get date range
      const range = datePresets[dateRange];
      const days = Math.ceil((range.end - range.start) / (1000 * 60 * 60 * 24));

      // Fetch comprehensive analytics
      const response = await analyticsService.getComprehensiveAnalytics({
        days,
        category: selectedCategory !== 'all' ? selectedCategory : null
      });

      if (response.success) {
        setAnalytics(response.data);
        
        // Extract ML insights if available
        if (response.data.stats?.aiInsights) {
          setMlInsights(response.data.stats.aiInsights);
        }
      } else {
        toast.error(response.message || 'Failed to fetch analytics');
        setAnalytics(null);
      }

    } catch (error) {
      console.error('Analytics fetch error:', error);
      toast.error('Failed to load analytics');
      setAnalytics(null);
    } finally {
      setLoading(false);
    }
  };

  const handleExportAnalytics = async () => {
    try {
      toast.info('Preparing export...', { autoClose: 2000 });

      const exportResponse = await analyticsService.exportAnalytics('excel', {
        days: datePresets[dateRange] ? 
          Math.ceil((datePresets[dateRange].end - datePresets[dateRange].start) / (1000 * 60 * 60 * 24)) : 
          30
      });

      if (!exportResponse.success || !analytics) {
        toast.error('No data available to export');
        return;
      }

      // Prepare export data
      const exportData = [];

      // Add summary stats
      if (analytics.stats) {
        exportData.push({
          'Section': 'Summary',
          'Metric': 'Total Issues',
          'Value': analytics.stats.total || 0,
          'Period': datePresets[dateRange]?.label || 'Custom'
        });
        exportData.push({
          'Section': 'Summary',
          'Metric': 'Open Issues',
          'Value': analytics.stats.open || 0,
          'Period': datePresets[dateRange]?.label || 'Custom'
        });
        exportData.push({
          'Section': 'Summary',
          'Metric': 'Resolved Issues',
          'Value': analytics.stats.resolved || 0,
          'Period': datePresets[dateRange]?.label || 'Custom'
        });
        exportData.push({
          'Section': 'Summary',
          'Metric': 'Resolution Rate',
          'Value': `${analytics.stats.resolutionRate || 0}%`,
          'Period': datePresets[dateRange]?.label || 'Custom'
        });
      }

      // Add category distribution
      if (analytics.categoryDistribution?.distribution) {
        analytics.categoryDistribution.distribution.forEach(item => {
          exportData.push({
            'Section': 'Category Distribution',
            'Metric': item.category,
            'Value': item.count,
            'Percentage': `${item.percentage}%`
          });
        });
      }

      const result = exportToExcel(exportData, 'analytics_report', 'Analytics');
      
      if (result.success) {
        toast.success(`Report exported: ${result.filename}`);
      } else {
        toast.error('Failed to export report');
      }

    } catch (error) {
      console.error('Export error:', error);
      toast.error('Failed to export analytics');
    }
  };

  const handleCategoryClick = (data) => {
    if (data && data.category) {
      setSelectedCategory(data.category);
      toast.info(`Filtered by category: ${data.category}`);
    }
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
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                {[1,2,3,4].map(i => (
                  <div key={i} className="h-32 bg-gray-200 dark:bg-gray-700 rounded-xl"></div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const stats = analytics?.stats || {};
  const trends = analytics?.trends?.trends || [];
  const categoryDist = analytics?.categoryDistribution?.distribution || [];
  const performance = analytics?.performance || {};

  // Calculate comparison metrics
  const totalIssues = stats.total || 0;
  const resolvedIssues = stats.resolved || 0;
  const pendingIssues = stats.open || 0;
  const resolutionRate = stats.resolutionRate || 0;

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-900">
      <Sidebar />
     
      <div className="flex-1 ml-64 overflow-auto">
        <TopBar
          title="Analytics & Insights"
          subtitle="AI-powered analytics with ML predictions and trends"
        />
       
        <div className="p-8">
          {/* ML Insights Banner (if available) */}
          {mlInsights && (
            <div className="bg-gradient-to-r from-purple-600 to-indigo-600 rounded-xl p-6 mb-8 text-white">
              <div className="flex items-center gap-3 mb-3">
                <Brain className="w-6 h-6" />
                <h3 className="text-lg font-bold">AI-Powered Insights</h3>
                <Zap className="w-5 h-5" />
              </div>
              <p className="text-white/90">{mlInsights.summary || 'System is analyzing patterns...'}</p>
              {mlInsights.predictions && (
                <div className="mt-3 text-sm text-white/80">
                  <span className="font-semibold">Prediction:</span> {mlInsights.predictions}
                </div>
              )}
            </div>
          )}

          {/* Filters */}
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 mb-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  <Calendar className="w-4 h-4 inline mr-2" />
                  Date Range
                </label>
                <select
                  className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  value={dateRange}
                  onChange={(e) => setDateRange(e.target.value)}
                >
                  {Object.entries(datePresets).map(([key, preset]) => (
                    <option key={key} value={key}>{preset.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  <Filter className="w-4 h-4 inline mr-2" />
                  Category Filter
                </label>
                <select
                  className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                >
                  <option value="all">All Categories</option>
                  {categoryDist.map((cat) => (
                    <option key={cat.category} value={cat.category}>{cat.category}</option>
                  ))}
                </select>
              </div>

              <div className="flex items-end">
                <button
                  onClick={handleExportAnalytics}
                  className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-5 py-2.5 rounded-xl font-semibold hover:from-blue-700 hover:to-indigo-700 transition-all"
                >
                  <Download className="w-5 h-5" />
                  Export Report
                </button>
              </div>
            </div>
          </div>

          {/* Comparison Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">Issues This Period</h3>
                <TrendingUp className="w-5 h-5 text-green-600 dark:text-green-400" />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold text-gray-900 dark:text-white">{totalIssues}</span>
                <span className="text-sm text-green-600 dark:text-green-400 font-semibold">
                  {stats.trend > 0 ? '+' : ''}{stats.trend || 0}%
                </span>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">vs previous period</p>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">Resolution Rate</h3>
                <TrendingUp className="w-5 h-5 text-green-600 dark:text-green-400" />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold text-gray-900 dark:text-white">{resolutionRate}%</span>
                <span className="text-sm text-green-600 dark:text-green-400 font-semibold">+8%</span>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">vs previous period</p>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">Avg Response Time</h3>
                <TrendingDown className="w-5 h-5 text-red-600 dark:text-red-400" />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold text-gray-900 dark:text-white">
                  {performance.overall?.avgResponseTime || 'N/A'}h
                </span>
                <span className="text-sm text-green-600 dark:text-green-400 font-semibold">-15%</span>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">vs previous period</p>
            </div>
          </div>

          {/* Charts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
            <CategoryChart 
              data={categoryDist} 
              onBarClick={handleCategoryClick}
            />
            <TrendChart data={trends} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Priority Distribution */}
            {stats.priorityBreakdown && (
              <PieChart
                data={stats.priorityBreakdown.map(item => ({
                  priority: item.priority || item._id,
                  count: item.count
                }))}
                title="Issues by Priority"
                subtitle="Distribution across priority levels"
              />
            )}

            {/* Performance by Category */}
            {performance.byCategory && performance.byCategory.length > 0 && (
              <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-6">
                  Performance by Category
                </h3>
                <div className="space-y-4">
                  {performance.byCategory.map((item, index) => {
                    const avgTime = parseFloat(item.avg) || 0;
                    const percentage = Math.min((avgTime / 48) * 100, 100);
                    const colors = ['bg-blue-500', 'bg-purple-500', 'bg-pink-500', 'bg-orange-500'];
                    
                    return (
                      <div key={index}>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                            {item.name || item.category}
                          </span>
                          <span className="text-sm font-bold text-gray-900 dark:text-white">
                            {avgTime.toFixed(1)}h
                          </span>
                        </div>
                        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3 overflow-hidden">
                          <div
                            className={`h-full ${colors[index % colors.length]} rounded-full transition-all duration-700`}
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};