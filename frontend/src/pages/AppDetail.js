import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Shield, ArrowLeft, Calendar, DollarSign, ExternalLink } from "lucide-react";
import TrustBadge from "@/components/TrustBadge";
import VerifiedBadge from "@/components/VerifiedBadge";
import StarRating, { InteractiveStarRating } from "@/components/StarRating";
import { toast } from "sonner";
import { getAffiliateCode } from "@/utils/affiliate";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;
const COMMISSION_RATE = 0.20;

export default function AppDetail() {
  const { appId } = useParams();
  const navigate = useNavigate();
  const [app, setApp] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState(false);
  const [user, setUser] = useState(null);
  const [hasPurchased, setHasPurchased] = useState(false);
  const [hasReviewed, setHasReviewed] = useState(false);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewText, setReviewText] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    const userData = localStorage.getItem("user");
    if (userData) {
      setUser(JSON.parse(userData));
    }
    fetchAppDetail();
    fetchReviews();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appId]);

  useEffect(() => {
    if (user && appId) {
      checkPurchaseStatus();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, appId]);

  const fetchAppDetail = async () => {
    try {
      const response = await axios.get(`${API}/apps/${appId}`);
      setApp(response.data);
    } catch (error) {
      toast.error("Failed to load app details");
      navigate("/marketplace");
    } finally {
      setLoading(false);
    }
  };

  const fetchReviews = async () => {
    try {
      const response = await axios.get(`${API}/reviews/${appId}`);
      setReviews(response.data);
    } catch (error) {
      console.error("Failed to load reviews:", error);
    }
  };

  const checkPurchaseStatus = async () => {
    try {
      const response = await axios.get(`${API}/purchases/check/${user.id}/${appId}`);
      setHasPurchased(response.data.has_purchased);
      
      // Check if user has already reviewed
      if (response.data.has_purchased) {
        const reviewsResponse = await axios.get(`${API}/reviews/${appId}`);
        const userReview = reviewsResponse.data.find(r => r.buyer_id === user.id);
        setHasReviewed(!!userReview);
      }
    } catch (error) {
      console.error("Failed to check purchase status:", error);
    }
  };

  const handlePurchase = async () => {
    if (!user) {
      toast.error("Please login to purchase");
      navigate("/auth");
      return;
    }

    setPurchasing(true);
    try {
      const affiliateCode = getAffiliateCode();
      
      await axios.post(`${API}/purchases`, {
        app_id: app.id,
        buyer_id: user.id,
        affiliate_code: affiliateCode
      });
      
      const commission = (app.pricing_amount * COMMISSION_RATE).toFixed(2);
      const sellerEarnings = (app.pricing_amount * (1 - COMMISSION_RATE)).toFixed(2);
      
      if (affiliateCode) {
        toast.success(`Purchase successful! Affiliate earned commission.`);
      } else {
        toast.success(`Purchase successful! (Platform fee: $${commission}, Seller receives: $${sellerEarnings})`);
      }
      
      setHasPurchased(true);
      navigate("/my-purchases");
    } catch (error) {
      toast.error(error.response?.data?.detail || "Purchase failed");
    } finally {
      setPurchasing(false);
    }
  };

  const handleSubmitReview = async () => {
    if (reviewRating === 0) {
      toast.error("Please select a rating");
      return;
    }
    if (!reviewText.trim()) {
      toast.error("Please write a review");
      return;
    }

    setSubmittingReview(true);
    try {
      await axios.post(`${API}/reviews`, {
        app_id: appId,
        buyer_id: user.id,
        rating: reviewRating,
        review_text: reviewText
      });
      
      toast.success("Review submitted successfully!");
      setShowReviewForm(false);
      setReviewRating(0);
      setReviewText("");
      setHasReviewed(true);
      fetchReviews();
      fetchAppDetail();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to submit review");
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <p className="text-slate-600">Loading...</p>
      </div>
    );
  }

  if (!app) {
    return null;
  }

  const commissionAmount = (app.pricing_amount * COMMISSION_RATE).toFixed(2);
  const sellerReceives = (app.pricing_amount * (1 - COMMISSION_RATE)).toFixed(2);

  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="border-b border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Shield className="w-8 h-8 text-indigo-600" />
            <span className="text-2xl font-bold text-slate-900">AI App Market</span>
          </div>
          <Button
            data-testid="back-to-marketplace-btn"
            onClick={() => navigate("/marketplace")}
            variant="outline"
            className="rounded-full border-slate-200 flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Marketplace
          </Button>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="grid lg:grid-cols-[1fr_400px] gap-8">
          <div>
            <div className="bg-white border border-slate-200 rounded-xl p-8 mb-6">
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-3">
                    <span className="inline-block px-3 py-1 bg-indigo-100 text-indigo-700 text-sm font-medium rounded-full">
                      {app.category}
                    </span>
                    {app.seller_is_verified && <VerifiedBadge size="medium" />}
                  </div>
                  <h1 className="text-4xl font-bold text-slate-900 mb-3">{app.name}</h1>
                  {app.review_count > 0 && (
                    <div className="flex items-center gap-2">
                      <StarRating rating={app.average_rating} showNumber={true} size="medium" />
                      <span className="text-slate-600">({app.review_count} reviews)</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-4 text-sm text-slate-600 mb-6">
                <div className="flex items-center gap-1">
                  <Calendar className="w-4 h-4" />
                  {new Date(app.created_at).toLocaleDateString()}
                </div>
                <div className="flex items-center gap-1">
                  <DollarSign className="w-4 h-4" />
                  ${app.pricing_amount} {app.pricing_type === "monthly" ? "/month" : "one-time"}
                </div>
              </div>

              <div className="prose max-w-none">
                <h2 className="text-xl font-bold text-slate-900 mb-3">Description</h2>
                <p className="text-slate-700 leading-relaxed">{app.description}</p>
              </div>

              {app.demo_url && (
                <div className="mt-6">
                  <a
                    href={app.demo_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-indigo-600 hover:text-indigo-700 font-medium"
                  >
                    <ExternalLink className="w-4 h-4" />
                    View Demo
                  </a>
                </div>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-8 mb-6">
              <h2 className="text-2xl font-bold text-slate-900 mb-4">Trust Analysis</h2>
              <div className="bg-slate-50 rounded-lg p-6 border border-slate-200">
                <p className="text-slate-700 leading-relaxed">{app.ai_explanation}</p>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-8">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-slate-900">Reviews ({app.review_count})</h2>
                {hasPurchased && !hasReviewed && (
                  <Button
                    data-testid="write-review-btn"
                    onClick={() => setShowReviewForm(!showReviewForm)}
                    className="rounded-full bg-indigo-600 hover:bg-indigo-700 text-white"
                  >
                    Write a Review
                  </Button>
                )}
              </div>

              {showReviewForm && (
                <div className="mb-8 p-6 bg-slate-50 rounded-lg border border-slate-200">
                  <h3 className="font-bold text-slate-900 mb-4">Your Review</h3>
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-slate-700 mb-2">Rating</label>
                    <InteractiveStarRating rating={reviewRating} onChange={setReviewRating} />
                  </div>
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-slate-700 mb-2">Review</label>
                    <Textarea
                      data-testid="review-text-input"
                      value={reviewText}
                      onChange={(e) => setReviewText(e.target.value)}
                      rows={4}
                      className="rounded-lg border-slate-200"
                      placeholder="Share your experience with this app..."
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button
                      data-testid="submit-review-btn"
                      onClick={handleSubmitReview}
                      disabled={submittingReview}
                      className="rounded-full bg-indigo-600 hover:bg-indigo-700 text-white"
                    >
                      {submittingReview ? "Submitting..." : "Submit Review"}
                    </Button>
                    <Button
                      onClick={() => setShowReviewForm(false)}
                      variant="outline"
                      className="rounded-full"
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              )}

              {reviews.length === 0 ? (
                <p className="text-slate-600 text-center py-8">No reviews yet. Be the first to review!</p>
              ) : (
                <div className="space-y-4">
                  {reviews.map((review) => (
                    <div
                      key={review.id}
                      data-testid={`review-${review.id}`}
                      className="p-6 bg-slate-50 rounded-lg border border-slate-200"
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <div className="font-medium text-slate-900 mb-1">{review.buyer_email}</div>
                          <StarRating rating={review.rating} showNumber={false} size="small" />
                        </div>
                        <span className="text-sm text-slate-500">
                          {new Date(review.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-slate-700 mt-3">{review.review_text}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div>
            <div className="bg-white border border-slate-200 rounded-xl p-6 sticky top-6">
              <div className="mb-6">
                <TrustBadge score={app.trust_score} riskLevel={app.risk_level} size="large" />
              </div>

              <div className="mb-6">
                <div className="text-3xl font-bold text-slate-900 mb-1">
                  ${app.pricing_amount}
                </div>
                <div className="text-sm text-slate-600">
                  {app.pricing_type === "monthly" ? "Per month" : "One-time payment"}
                </div>
              </div>

              <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-lg">
                <div className="text-sm font-medium text-amber-900 mb-2">Commission Breakdown</div>
                <div className="space-y-1 text-sm text-amber-800">
                  <div className="flex justify-between">
                    <span>Total Price:</span>
                    <span className="font-medium">${app.pricing_amount}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Platform Fee (20%):</span>
                    <span className="font-medium">-${commissionAmount}</span>
                  </div>
                  <div className="flex justify-between pt-1 border-t border-amber-300">
                    <span>Seller Receives:</span>
                    <span className="font-bold">${sellerReceives}</span>
                  </div>
                </div>
              </div>

              {hasPurchased ? (
                <div className="mb-4 p-4 bg-emerald-50 border border-emerald-200 rounded-lg text-center">
                  <p className="text-emerald-700 font-medium">✓ Already Purchased</p>
                </div>
              ) : (
                <Button
                  data-testid="purchase-app-btn"
                  onClick={handlePurchase}
                  disabled={purchasing}
                  className="w-full rounded-full bg-indigo-600 hover:bg-indigo-700 text-white py-6 text-lg"
                >
                  {purchasing ? "Processing..." : "Purchase Now"}
                </Button>
              )}

              <p className="text-xs text-slate-500 text-center mt-4">
                Secure payment powered by Stripe (Mock)
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
