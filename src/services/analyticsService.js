import { getData } from '../utils/apiUtils';
import { toast } from '../utils/toast';

/**
 * Analytics Service
 * Service for fetching analytics, trends, and ML-powered insights
 */

export const analyticsService = {
  /**
   * Get dashboard analytics/stats
   */
  async getDashboardStats(hostelId = null) {
    try {
      const queryParams = hostelId ? `?hostelId=${hostelId}` : '';
      const response = await getData(`/analytics/dashboard${queryParams}`);
      
      if (!response.success) {
        toast.error(response.message || 'Failed to fetch dashboard stats');
        return { success: false, data: null, message: response.message };
      }

      return response;
    } catch (error) {
      console.error('Get dashboard stats error:', error);
      toast.error('Failed to fetch dashboard statistics');
      return { success: false, data: null, message: error.message };
    }
  },

  /**
   * Get issue trends over time
   */
  async getTrends(days = 7, hostelId = null) {
    try {
      const params = new URLSearchParams();
      params.append('days', days);
      if (hostelId) params.append('hostelId', hostelId);

      const response = await getData(`/analytics/trends?${params.toString()}`);
      
      if (!response.success) {
        toast.error(response.message || 'Failed to fetch trends');
        return { success: false, data: null, message: response.message };
      }

      return response;
    } catch (error) {
      console.error('Get trends error:', error);
      toast.error('Failed to fetch trends data');
      return { success: false, data: null, message: error.message };
    }
  },

  /**
   * Get category distribution
   */
  async getCategoryDistribution(days = 30, hostelId = null) {
    try {
      const params = new URLSearchParams();
      params.append('days', days);
      if (hostelId) params.append('hostelId', hostelId);

      const response = await getData(`/analytics/category-distribution?${params.toString()}`);
      
      if (!response.success) {
        toast.error(response.message || 'Failed to fetch category distribution');
        return { success: false, data: null, message: response.message };
      }

      return response;
    } catch (error) {
      console.error('Get category distribution error:', error);
      toast.error('Failed to fetch category data');
      return { success: false, data: null, message: error.message };
    }
  },

  /**
   * Get performance metrics
   */
  async getPerformanceMetrics(hostelId = null, startDate = null, endDate = null) {
    try {
      const params = new URLSearchParams();
      if (hostelId) params.append('hostelId', hostelId);
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);

      const response = await getData(`/analytics/performance?${params.toString()}`);
      
      if (!response.success) {
        toast.error(response.message || 'Failed to fetch performance metrics');
        return { success: false, data: null, message: response.message };
      }

      return response;
    } catch (error) {
      console.error('Get performance metrics error:', error);
      toast.error('Failed to fetch performance data');
      return { success: false, data: null, message: error.message };
    }
  },

  /**
   * Get heat map data (hotspots)
   */
  async getHeatMap(priority = 'EMERGENCY', days = 30) {
    try {
      const params = new URLSearchParams();
      params.append('priority', priority);
      params.append('days', days);

      const response = await getData(`/analytics/heat-map?${params.toString()}`);
      
      if (!response.success) {
        toast.error(response.message || 'Failed to fetch heat map data');
        return { success: false, data: null, message: response.message };
      }

      return response;
    } catch (error) {
      console.error('Get heat map error:', error);
      toast.error('Failed to fetch heat map data');
      return { success: false, data: null, message: error.message };
    }
  },

  /**
   * Get staff leaderboard
   */
  async getStaffLeaderboard() {
    try {
      const response = await getData('/analytics/staff-leaderboard');
      
      if (!response.success) {
        toast.error(response.message || 'Failed to fetch staff leaderboard');
        return { success: false, data: null, message: response.message };
      }

      return response;
    } catch (error) {
      console.error('Get staff leaderboard error:', error);
      toast.error('Failed to fetch staff leaderboard');
      return { success: false, data: null, message: error.message };
    }
  },

  /**
   * Get comprehensive analytics (all data at once)
   */
  async getComprehensiveAnalytics(filters = {}) {
    try {
      const [
        dashboardStats,
        trends,
        categoryDist,
        performance
      ] = await Promise.allSettled([
        this.getDashboardStats(filters.hostelId),
        this.getTrends(filters.days || 7, filters.hostelId),
        this.getCategoryDistribution(filters.days || 30, filters.hostelId),
        this.getPerformanceMetrics(filters.hostelId, filters.startDate, filters.endDate)
      ]);

      return {
        success: true,
        data: {
          stats: dashboardStats.status === 'fulfilled' ? dashboardStats.value.data : null,
          trends: trends.status === 'fulfilled' ? trends.value.data : null,
          categoryDistribution: categoryDist.status === 'fulfilled' ? categoryDist.value.data : null,
          performance: performance.status === 'fulfilled' ? performance.value.data : null,
        }
      };
    } catch (error) {
      console.error('Get comprehensive analytics error:', error);
      toast.error('Failed to fetch analytics data');
      return { success: false, data: null, message: error.message };
    }
  },

  /**
   * Export analytics data
   */
  async exportAnalytics(format = 'excel', filters = {}) {
    try {
      // This would call a backend endpoint that generates and returns a file
      // For now, we'll fetch the data and let the frontend handle export
      const analytics = await this.getComprehensiveAnalytics(filters);
      
      if (!analytics.success) {
        toast.error('Failed to prepare export data');
        return { success: false };
      }

      return {
        success: true,
        data: analytics.data,
        format
      };
    } catch (error) {
      console.error('Export analytics error:', error);
      toast.error('Failed to export analytics');
      return { success: false, message: error.message };
    }
  }
};

export default analyticsService;