import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom'; // Added useNavigate
import { Mail, ArrowLeft, CheckCircle, Loader } from 'lucide-react';
import { postData } from '../utils/apiUtils';
import { openAlertBox } from '../utils/toast';

export const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const navigate = useNavigate(); // For navigation if needed later

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      // 1. Call the backend API to request a password reset
      // This endpoint typically sends an email with a link or OTP
      const response = await postData('/auth/forgot-password', { email });

      if (response.success) {
        // 2. If successful, update state to show the success UI
        setEmailSent(true);
        openAlertBox('Success', response.message || 'Password reset instructions sent to your email.', 'success');
        
        // Optional: If your flow requires entering an OTP on the next screen, 
        // you might redirect here instead. For now, we show the success UI as per your design.
      } else {
        // 3. Handle errors (e.g., email not found)
        openAlertBox('Error', response.message || 'Failed to send reset email', 'error');
      }
    } catch (error) {
      console.error("Forgot password error:", error);
      openAlertBox('Error', 'An unexpected error occurred. Please try again later.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-xl border border-gray-200 p-8">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-8 h-8 text-white" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900">Forgot Password?</h2>
            <p className="text-gray-600 mt-2">
              Enter your email and we'll send you instructions to reset your password.
            </p>
          </div>

          {!emailSent ? (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Email Address</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Mail className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    type="email"
                    required
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                    placeholder="name@university.edu"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold py-3 rounded-xl transition-all duration-200 shadow-lg disabled:opacity-70 flex items-center justify-center"
              >
                {isLoading ? <Loader className="w-5 h-5 animate-spin" /> : 'Send Reset Link'}
              </button>
            </form>
          ) : (
            <div className="text-center py-4">
              <CheckCircle className="w-16 h-16 text-green-600 mx-auto mb-4" />
              <p className="text-gray-700 mb-6">Check your email for password reset instructions!</p>
              {/* Optional: Add a button to retry or re-enter email if they made a typo */}
              <button 
                onClick={() => setEmailSent(false)}
                className="text-sm text-blue-600 hover:text-blue-800 font-medium"
              >
                Didn't receive code? Try again
              </button>
            </div>
          )}

          <div className="mt-6 text-center">
            <Link to="/login" className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-700 font-medium">
              <ArrowLeft className="w-4 h-4" />
              Back to Login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};