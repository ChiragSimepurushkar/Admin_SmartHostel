import { getData, postData, postFormData, putData, patchData, deleteData } from '../utils/apiUtils';
import { toast } from '../utils/toast';

/**
 * Issue Service
 * Service for managing issues with ML/RAG integration
 */

export const issueService = {
  /**
   * Get all issues with optional filters
   */
  async getIssues(filters = {}) {
    try {
      const params = new URLSearchParams();
      
      // Add filters to params
      Object.keys(filters).forEach(key => {
        if (filters[key] !== null && filters[key] !== undefined && filters[key] !== '') {
          params.append(key, filters[key]);
        }
      });

      const queryString = params.toString();
      const endpoint = queryString ? `/issues?${queryString}` : '/issues';
      
      const response = await getData(endpoint);
      
      if (!response.success) {
        toast.error(response.message || 'Failed to fetch issues');
        return { success: false, data: [], message: response.message };
      }

      return response;
    } catch (error) {
      console.error('Get issues error:', error);
      toast.error('Failed to fetch issues');
      return { success: false, data: [], message: error.message };
    }
  },

  /**
   * Get single issue by ID with full details
   */
  async getIssueById(issueId) {
    try {
      const response = await getData(`/issues/${issueId}`);
      
      if (!response.success) {
        toast.error(response.message || 'Failed to fetch issue');
        return { success: false, data: null, message: response.message };
      }

      return response;
    } catch (error) {
      console.error('Get issue by ID error:', error);
      toast.error('Failed to fetch issue details');
      return { success: false, data: null, message: error.message };
    }
  },

  /**
   * Create new issue with file upload support
   * Includes ML-powered category/priority detection and duplicate detection
   */
  async createIssue(issueData, files = []) {
    try {
      let response;

      if (files && files.length > 0) {
        // Create FormData for file upload
        const formData = new FormData();
        
        // Append text fields
        Object.keys(issueData).forEach(key => {
          if (issueData[key] !== null && issueData[key] !== undefined) {
            formData.append(key, issueData[key]);
          }
        });

        // Append files
        files.forEach(file => {
          formData.append('media', file);
        });

        response = await postFormData('/issues', formData);
      } else {
        // Regular JSON request
        response = await postData('/issues', issueData);
      }

      if (!response.success) {
        // Check for duplicate confirmation requirement
        if (response.data?.requiresConfirmation) {
          return {
            success: false,
            requiresConfirmation: true,
            similarIssue: response.data.similarIssue,
            similarityScore: response.data.similarityScore,
            message: response.message
          };
        }

        toast.error(response.message || 'Failed to create issue');
        return response;
      }

      // Success - show AI insights if available
      const aiAnalysis = response.data?.aiAnalysis;
      if (aiAnalysis) {
        if (aiAnalysis.suggestedCategory !== issueData.category) {
          toast.info(`AI suggested category: ${aiAnalysis.suggestedCategory} (${(aiAnalysis.confidence * 100).toFixed(0)}% confidence)`);
        }
        
        if (response.data.autoAssigned) {
          toast.success(`Issue created and auto-assigned to ${response.data.assignedStaff?.fullName}`);
        } else {
          toast.success(response.message || 'Issue created successfully');
        }
      } else {
        toast.success(response.message || 'Issue created successfully');
      }

      return response;
    } catch (error) {
      console.error('Create issue error:', error);
      toast.error('Failed to create issue');
      return { success: false, message: error.message };
    }
  },

  /**
   * Create issue with duplicate confirmation
   */
  async createIssueWithForce(issueData, files = []) {
    try {
      const dataWithForce = { ...issueData, forceDuplicate: true };
      return await this.createIssue(dataWithForce, files);
    } catch (error) {
      console.error('Create issue with force error:', error);
      toast.error('Failed to create issue');
      return { success: false, message: error.message };
    }
  },

  /**
   * Update issue status
   */
  async updateStatus(issueId, status, remarks = '') {
    try {
      const response = await patchData(`/issues/${issueId}/status`, {
        status,
        remarks
      });

      if (!response.success) {
        toast.error(response.message || 'Failed to update status');
        return response;
      }

      toast.success(`Status updated to ${status}`);
      return response;
    } catch (error) {
      console.error('Update status error:', error);
      toast.error('Failed to update issue status');
      return { success: false, message: error.message };
    }
  },

  /**
   * Assign issue to staff with AI recommendations
   */
  async assignIssue(issueId, staffId, priority = null, remarks = '') {
    try {
      const response = await postData(`/issues/${issueId}/assign`, {
        staffId,
        priority,
        remarks
      });

      if (!response.success) {
        toast.error(response.message || 'Failed to assign issue');
        return response;
      }

      toast.success('Issue assigned successfully');
      return response;
    } catch (error) {
      console.error('Assign issue error:', error);
      toast.error('Failed to assign issue');
      return { success: false, message: error.message };
    }
  },

  /**
   * Get AI-powered staff recommendations for an issue
   */
  async getStaffRecommendations(issueId) {
    try {
      const response = await getData(`/issues/${issueId}/recommendations`);

      if (!response.success) {
        toast.error(response.message || 'Failed to get staff recommendations');
        return { success: false, data: null, message: response.message };
      }

      return response;
    } catch (error) {
      console.error('Get staff recommendations error:', error);
      toast.error('Failed to get AI recommendations');
      return { success: false, data: null, message: error.message };
    }
  },

  /**
   * Auto-assign using AI recommendation
   */
  async assignWithRecommendation(issueId, useTopRecommendation = true) {
    try {
      const response = await postData(`/issues/${issueId}/assign-recommended`, {
        useTopRecommendation
      });

      if (!response.success) {
        toast.error(response.message || 'Failed to auto-assign issue');
        return response;
      }

      toast.success(`Auto-assigned to ${response.data?.assignedStaff?.fullName}`);
      return response;
    } catch (error) {
      console.error('Assign with recommendation error:', error);
      toast.error('Failed to auto-assign issue');
      return { success: false, message: error.message };
    }
  },

  /**
   * Add comment to issue
   */
  async addComment(issueId, comment, parentComment = null) {
    try {
      const response = await postData(`/issues/${issueId}/comments`, {
        comment,
        parentComment
      });

      if (!response.success) {
        toast.error(response.message || 'Failed to add comment');
        return response;
      }

      toast.success('Comment added successfully');
      return response;
    } catch (error) {
      console.error('Add comment error:', error);
      toast.error('Failed to add comment');
      return { success: false, message: error.message };
    }
  },

  /**
   * Toggle reaction on issue
   */
  async toggleReaction(issueId, type) {
    try {
      const response = await postData(`/issues/${issueId}/reactions`, {
        type
      });

      if (!response.success) {
        toast.error(response.message || 'Failed to toggle reaction');
        return response;
      }

      return response;
    } catch (error) {
      console.error('Toggle reaction error:', error);
      toast.error('Failed to toggle reaction');
      return { success: false, message: error.message };
    }
  },

  /**
   * Link issue as duplicate
   */
  async linkAsDuplicate(issueId, masterIssueId) {
    try {
      const response = await postData(`/issues/${issueId}/link-duplicate`, {
        masterIssueId
      });

      if (!response.success) {
        toast.error(response.message || 'Failed to link as duplicate');
        return response;
      }

      toast.success('Issue linked as duplicate');
      return response;
    } catch (error) {
      console.error('Link as duplicate error:', error);
      toast.error('Failed to link issue');
      return { success: false, message: error.message };
    }
  },

  /**
   * Get duplicates of an issue
   */
  async getDuplicates(issueId) {
    try {
      const response = await getData(`/issues/${issueId}/duplicates`);

      if (!response.success) {
        toast.error(response.message || 'Failed to fetch duplicates');
        return { success: false, data: [], message: response.message };
      }

      return response;
    } catch (error) {
      console.error('Get duplicates error:', error);
      toast.error('Failed to fetch duplicates');
      return { success: false, data: [], message: error.message };
    }
  },

  /**
   * Merge duplicate issue
   */
  async mergeIssue(issueId, targetId) {
    try {
      const response = await postData(`/issues/${issueId}/merge`, {
        targetId
      });

      if (!response.success) {
        toast.error(response.message || 'Failed to merge issues');
        return response;
      }

      toast.success('Issues merged successfully');
      return response;
    } catch (error) {
      console.error('Merge issue error:', error);
      toast.error('Failed to merge issues');
      return { success: false, message: error.message };
    }
  },

  /**
   * Bulk update issues
   */
  async bulkUpdate(issueIds, updates) {
    try {
      const response = await patchData('/issues/bulk-update', {
        issueIds,
        updates
      });

      if (!response.success) {
        toast.error(response.message || 'Failed to update issues');
        return response;
      }

      toast.success(`${issueIds.length} issues updated successfully`);
      return response;
    } catch (error) {
      console.error('Bulk update error:', error);
      toast.error('Failed to update issues');
      return { success: false, message: error.message };
    }
  },

  /**
   * Delete issue (soft delete)
   */
  async deleteIssue(issueId) {
    try {
      const response = await deleteData(`/issues/${issueId}`);

      if (!response.success) {
        toast.error(response.message || 'Failed to delete issue');
        return response;
      }

      toast.success('Issue deleted successfully');
      return response;
    } catch (error) {
      console.error('Delete issue error:', error);
      toast.error('Failed to delete issue');
      return { success: false, message: error.message };
    }
  },

  /**
   * Get issue statistics
   */
  async getIssueStats(filters = {}) {
    try {
      const params = new URLSearchParams(filters);
      const response = await getData(`/issues/stats?${params.toString()}`);

      if (!response.success) {
        toast.error(response.message || 'Failed to fetch statistics');
        return { success: false, data: null, message: response.message };
      }

      return response;
    } catch (error) {
      console.error('Get issue stats error:', error);
      toast.error('Failed to fetch statistics');
      return { success: false, data: null, message: error.message };
    }
  }
};

export default issueService;
