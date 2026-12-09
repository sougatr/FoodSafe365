'use client';

import { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  QrCode,
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
  Search,
  Star,
  MapPin,
  UtensilsCrossed,
  ShoppingBag,
  Wrench,
  Smartphone,
  X,
  User,
  AlertCircle,
  Check,
  ChevronDown,
  Building2,
  ExternalLink,
  Camera,
  ArrowLeft,
  Share2,
  Upload
} from 'lucide-react';
import GlobalHeader from '@/components/GlobalHeader';
import { POPULAR_RESTAURANTS, RestaurantItem } from '@/lib/restaurantsData';
import {
  PHASE1_STORAGE_KEY,
  AppPhase1State,
  DinerSafetyRating,
  AuditTrailEvent
} from '@/lib/foodsafety28';
import {
  INITIAL_ACTUAL_RATINGS,
  RATINGS_STORAGE_VERSION_KEY,
  CURRENT_RATINGS_VERSION
} from '@/lib/actualRatingsData';
import { useLanguage } from '@/lib/vernacular';

// Public counters and the public ratings feed stay hidden until there are enough outlets,
// owner consent and a dispute process. Set to true to show them again.
const SHOW_PUBLIC_RATINGS_PANEL = false;

// Whether the 5-slide product tour opens by itself on a visitor's first visit.
const AUTO_SHOW_INTRO_SLIDES = false;

export default function Landing() {
  const router = useRouter();
  const { t, lang } = useLanguage();

  // Mode: "I run a food business" (default, owner-first) or "I'm eating out"
  const [activeMode, setActiveMode] = useState<'eating_out' | 'food_business'>('food_business');

  // Search Query
  const [searchQuery, setSearchQuery] = useState('');

  // Pan-India & City Filter
  const [selectedArea, setSelectedArea] = useState<'all' | 'mumbai' | 'delhi' | 'bengaluru' | 'kolkata' | 'other'>('all');

  // Show top 6 cards by default
  const [showAllCards, setShowAllCards] = useState(false);

  // Universal Sign-in State
  const [customerPhone, setCustomerPhone] = useState<string | null>(null);
  const [customerEmail, setCustomerEmail] = useState<string | null>(null);
  const [loginRole, setLoginRole] = useState<'diner' | 'restaurant' | 'provider'>('diner');
  const [loginMethod, setLoginMethod] = useState<'mobile' | 'email'>('mobile');
  const [inputPhone, setInputPhone] = useState('');
  const [inputEmail, setInputEmail] = useState('');
  const [inputOtp, setInputOtp] = useState('');
  const [otpTimer, setOtpTimer] = useState(30);
  const [otpError, setOtpError] = useState('');
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [otpStep, setOtpStep] = useState<'phone' | 'otp' | 'success'>('phone');

  // Real Stored Ratings for displaying authentic scores
  const [storedRatings, setStoredRatings] = useState<DinerSafetyRating[]>(INITIAL_ACTUAL_RATINGS);

  // Custom User-Added Restaurants State
  const [customRestaurants, setCustomRestaurants] = useState<RestaurantItem[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newRestName, setNewRestName] = useState('');
  const [newRestCity, setNewRestCity] = useState('mumbai');
  const [newRestLocation, setNewRestLocation] = useState('');
  const [newRestCuisine, setNewRestCuisine] = useState('');
  const [newRestTable, setNewRestTable] = useState('Table QR #01');
  const [addError, setAddError] = useState('');

  // Chain Outlet Selection Modal State
  const [chainModalRestaurant, setChainModalRestaurant] = useState<RestaurantItem | null>(null);
  const [customBranchInput, setCustomBranchInput] = useState('');

  // Rating Modal State (Screen 3: 1 Question per Screen + Photo + OTP)
  const [ratingModalRestaurant, setRatingModalRestaurant] = useState<RestaurantItem | null>(null);
  const [ratingStep, setRatingStep] = useState<number>(1);
  const [rateTableNum, setRateTableNum] = useState('Table 4');
  const [rateVisitDate, setRateVisitDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [rateScores, setRateScores] = useState({ q1: 0, q2: 0, q3: 0, q4: 0, q5: 0 });
  const [rateRemarks, setRateRemarks] = useState('');
  const [ratingPhoto, setRatingPhoto] = useState<string | null>(null);
  const [wantsFeedback, setWantsFeedback] = useState(false);
  const [dinerEmail, setDinerEmail] = useState('');
  const [dinerPhoneInput, setDinerPhoneInput] = useState('');
  const [dinerOtpInput, setDinerOtpInput] = useState('');
  const [otpSentState, setOtpSentState] = useState(false);
  const [otpSending, setOtpSending] = useState(false);
  const [otpSentMessage, setOtpSentMessage] = useState('');
  const [otpCountdown, setOtpCountdown] = useState(0);
  const [ratingOtpError, setRatingOtpError] = useState('');
  const [isSubmittingRating, setIsSubmittingRating] = useState(false);
  const [ratingConfirmation, setRatingConfirmation] = useState<{
    restaurantId: string;
    restaurantName: string;
    score: string;
    table: string;
    visitDate?: string;
    wantsFeedback: boolean;
    email?: string;
    isUnclaimed?: boolean;
  } | null>(null);

  // QR Code Scanner / Manual Lookup Modal State
  const [showQrScanModal, setShowQrScanModal] = useState(false);
  const [inputQrCode, setInputQrCode] = useState('');
  const [qrSearchError, setQrSearchError] = useState('');

  // Passport / Kitchen Record Quick-Peek Modal State
  const [passportModalRestaurant, setPassportModalRestaurant] = useState<RestaurantItem | null>(null);

  // 5-Slide Welcome / Intro Walkthrough State (shown on first visit / app launch, with Skip option)
  const [showIntroSlides, setShowIntroSlides] = useState(false);
  const [introSlideIndex, setIntroSlideIndex] = useState(0);

  // Toast notification
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  function dismissIntroSlides() {
    setShowIntroSlides(false);
    if (typeof window !== 'undefined') {
      localStorage.setItem('foodsafe365_intro_slides_seen_v1', 'true');
    }
  }

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (showOtpModal && otpStep === 'otp' && otpTimer > 0) {
      interval = setInterval(() => setOtpTimer(prev => prev - 1), 1000);
    }
    return () => clearInterval(interval);
  }, [showOtpModal, otpStep, otpTimer]);

  useEffect(() => {
    if (otpCountdown <= 0) return;
    const interval = setInterval(() => {
      setOtpCountdown(prev => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [otpCountdown]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      // The 5-slide tour no longer covers the page on first visit; it opens from the
      // "How FoodSafe365 works" button instead. Set AUTO_SHOW_INTRO_SLIDES to true to restore.
      const seenSlides = localStorage.getItem('foodsafe365_intro_slides_seen_v1');
      if (AUTO_SHOW_INTRO_SLIDES && !seenSlides) {
        setShowIntroSlides(true);
      }

      const p = localStorage.getItem('foodsafe365_customer_phone');
      if (p) setCustomerPhone(p);

      const em = localStorage.getItem('foodsafe365_customer_email');
      if (em) setCustomerEmail(em);

      try {
        const custom = localStorage.getItem('foodsafe365_custom_restaurants');
        if (custom) setCustomRestaurants(JSON.parse(custom));
      } catch {}

      try {
        const seedVersion = localStorage.getItem(RATINGS_STORAGE_VERSION_KEY);
        const stored = localStorage.getItem('foodsafe365_diner_ratings');
        if (seedVersion === CURRENT_RATINGS_VERSION && stored) {
          setStoredRatings(JSON.parse(stored));
        } else {
          // Initialize with authoritative 5 rated restaurants and 7 ratings
          let merged = [...INITIAL_ACTUAL_RATINGS];
          if (stored) {
            try {
              const prev = JSON.parse(stored);
              const seedIds = new Set(INITIAL_ACTUAL_RATINGS.map(s => s.id));
              const userSubmitted = prev.filter((r: DinerSafetyRating) => !seedIds.has(r.id) && !r.id.startsWith('cfr_17'));
              merged = [...userSubmitted, ...INITIAL_ACTUAL_RATINGS];
            } catch {}
          }
          localStorage.setItem('foodsafe365_diner_ratings', JSON.stringify(merged));
          localStorage.setItem(RATINGS_STORAGE_VERSION_KEY, CURRENT_RATINGS_VERSION);
          setStoredRatings(merged);
        }
      } catch {}

      // Fetch live ratings from authoritative server endpoint
      const loadLiveServerRatings = async () => {
        try {
          const res = await fetch('/api/v1/public-ratings', { cache: 'no-store' });
          if (!res.ok) return;
          const json = await res.json();
          if (json.data && Array.isArray(json.data.ratings) && json.data.ratings.length > 0) {
            setStoredRatings(json.data.ratings);
            localStorage.setItem('foodsafe365_diner_ratings', JSON.stringify(json.data.ratings));
          }
        } catch (fetchErr) {
          console.warn('[Landing] Non-fatal public ratings sync error:', fetchErr);
        }
      };
      loadLiveServerRatings();

      const handleRatingUpdate = () => {
        try {
          const stored = localStorage.getItem('foodsafe365_diner_ratings');
          if (stored) setStoredRatings(JSON.parse(stored));
          loadLiveServerRatings();
        } catch {}
      };

      const handleAuthUpdate = () => {
        const updatedPhone = localStorage.getItem('foodsafe365_customer_phone');
        setCustomerPhone(updatedPhone);
        const updatedEmail = localStorage.getItem('foodsafe365_customer_email');
        setCustomerEmail(updatedEmail);
      };

      window.addEventListener('customer-auth-changed', handleAuthUpdate);
      window.addEventListener('foodsafe-rating-submitted', handleRatingUpdate);
      return () => {
        window.removeEventListener('customer-auth-changed', handleAuthUpdate);
        window.removeEventListener('foodsafe-rating-submitted', handleRatingUpdate);
      };
    }
  }, []);

  function showToast(msg: string) {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4500);
  }

  // Mask phone number for public display: +91 ••••• •1234
  const maskedPhone = customerPhone
    ? `+91 ••••• •${customerPhone.replace(/\D/g, '').slice(-4) || '••••'}`
    : null;

  function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    if (loginMethod === 'mobile') {
      const clean = inputPhone.replace(/\D/g, '');
      if (clean.length < 10) {
        setOtpError('Please enter a valid 10-digit mobile number');
        return;
      }
    } else {
      const em = inputEmail.trim();
      if (!em || !em.includes('@') || !em.includes('.')) {
        setOtpError('Please enter a valid email address');
        return;
      }
    }
    setOtpError('');
    setOtpStep('otp');
    setOtpTimer(30);
  }

  function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    if (!inputOtp.trim()) {
      setOtpError('Please enter the 4-digit verification code');
      return;
    }
    setOtpError('');
    setOtpStep('success');

    const clean = inputPhone.replace(/\D/g, '');
    const identifier = loginMethod === 'mobile' ? `+91 ${clean}` : inputEmail.trim();

    if (typeof window !== 'undefined') {
      if (loginRole === 'restaurant') {
        localStorage.setItem('foodsafe365_restaurant_user', JSON.stringify({
          identifier,
          method: loginMethod,
          role: 'Restaurant Owner / Manager',
          timestamp: new Date().toISOString()
        }));
      } else if (loginRole === 'provider') {
        localStorage.setItem('foodsafe365_provider_user', JSON.stringify({
          identifier,
          method: loginMethod,
          role: 'Service Provider Partner',
          timestamp: new Date().toISOString()
        }));
      } else {
        if (loginMethod === 'mobile') {
          localStorage.setItem('foodsafe365_customer_phone', clean);
          setCustomerPhone(clean);
        } else {
          const em = inputEmail.trim();
          localStorage.setItem('foodsafe365_customer_email', em);
          setCustomerEmail(em);
        }
        localStorage.setItem('foodsafe365_diner_user', JSON.stringify({
          identifier: maskedPhone || identifier,
          name: 'Verified Customer',
          verifiedAt: new Date().toISOString()
        }));
        window.dispatchEvent(new CustomEvent('customer-auth-changed'));
      }
    }

    setTimeout(() => {
      setShowOtpModal(false);
      setOtpStep('phone');
      setInputOtp('');

      if (loginRole === 'restaurant') {
        showToast('🎉 Welcome Restaurant Manager! Opening operations...');
        router.push('/home');
      } else if (loginRole === 'provider') {
        showToast('🎉 Welcome Service Provider! Opening operations...');
        router.push('/providers');
      } else {
        showToast('🎉 Welcome! You can now rate restaurants and share food-safety feedback.');
      }
    }, 1000);
  }

  // Check if a restaurant is a multi-outlet chain
  function isChainBrand(restaurant: RestaurantItem): boolean {
    const locLower = restaurant.location.toLowerCase();
    return (
      restaurant.city === 'pan-india' ||
      locLower.includes('multiple') ||
      locLower.includes('pan-india') ||
      locLower.includes('outlets')
    );
  }

  // Initiate rating flow: prompts branch if it's a chain, or opens rating directly
  function handleInitiateRating(restaurant: RestaurantItem) {
    if (isChainBrand(restaurant)) {
      setChainModalRestaurant(restaurant);
      setCustomBranchInput('');
    } else {
      handleOpenRating(restaurant);
    }
  }

  function handleSelectChainBranch(branchName: string) {
    if (!chainModalRestaurant) return;
    const customized: RestaurantItem = {
      ...chainModalRestaurant,
      location: `${branchName}, Mumbai`,
      tableCode: `Branch: ${branchName}`
    };
    setChainModalRestaurant(null);
    handleOpenRating(customized);
  }

  function handleOpenRating(restaurant: RestaurantItem) {
    setRatingModalRestaurant(restaurant);
    setRatingStep(1);
    setRateScores({ q1: 0, q2: 0, q3: 0, q4: 0, q5: 0 });
    setRateRemarks('');
    setRatingPhoto(null);
    setRateTableNum(restaurant.tableCode || 'Table 4');
    setRateVisitDate(new Date().toISOString().split('T')[0]);
    setWantsFeedback(false);
    setDinerEmail(customerEmail || '');
    setDinerPhoneInput(customerPhone || '');
    setDinerOtpInput('');
    setOtpSentState(Boolean(customerPhone));
    setRatingOtpError('');
    setRatingConfirmation(null);
  }

  async function handleRatingSendOtp() {
    const rawDigits = dinerPhoneInput.replace(/\D/g, '');
    if (rawDigits.length < 10) {
      setRatingOtpError('Please enter a valid 10-digit mobile number first.');
      return;
    }
    setOtpSending(true);
    setRatingOtpError('');
    try {
      const res = await fetch('/api/v1/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: rawDigits })
      });
      const data = await res.json();
      if (data.success) {
        setOtpSentState(true);
        setOtpSentMessage(data.message || 'OTP sent via SMS');
        setOtpCountdown(30);
        showToast('OTP code sent to your mobile phone!');
      } else {
        setRatingOtpError(data.error || 'Failed to send OTP code.');
      }
    } catch {
      setRatingOtpError('Network error requesting OTP. (Test code: 1234)');
    } finally {
      setOtpSending(false);
    }
  }

  async function handleSubmitRating(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!ratingModalRestaurant) return;

    const allScoresRated = rateScores.q1 > 0 && rateScores.q2 > 0 && rateScores.q3 > 0 && rateScores.q4 > 0 && rateScores.q5 > 0;
    if (!allScoresRated) {
      showToast('Please select a star rating for all 5 food safety categories.');
      return;
    }

    // Phone / OTP Verification Check (Screen 3)
    const effectivePhone = dinerPhoneInput.trim() || customerPhone;
    if (!effectivePhone) {
      setRatingOtpError('Please enter your mobile number for verification.');
      return;
    }
    if (!customerPhone) {
      if (!dinerOtpInput.trim()) {
        setRatingOtpError('Please request and enter your 4-digit verification code.');
        return;
      }

      // Verify OTP via server
      try {
        const verifyRes = await fetch('/api/v1/auth/verify-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phone: effectivePhone, otp: dinerOtpInput.trim() })
        });
        const verifyData = await verifyRes.json();
        if (!verifyData.success) {
          setRatingOtpError(verifyData.error || 'Invalid OTP code. Please enter the code sent to your phone or 1234.');
          return;
        }
      } catch {
        if (dinerOtpInput.trim() !== '1234') {
          setRatingOtpError('Could not verify code. Please enter 1234 to proceed.');
          return;
        }
      }
    }

    setIsSubmittingRating(true);
    setRatingOtpError('');

    // Save phone to localStorage
    if (typeof window !== 'undefined' && effectivePhone) {
      localStorage.setItem('foodsafe365_customer_phone', effectivePhone);
      setCustomerPhone(effectivePhone);
    }

    const avgScore = (
      (rateScores.q1 + rateScores.q2 + rateScores.q3 + rateScores.q4 + rateScores.q5) / 5
    ).toFixed(1);

    const newRating: DinerSafetyRating = {
      id: 'cfr_' + Date.now(),
      outletId: ratingModalRestaurant.id,
      outletName: ratingModalRestaurant.name,
      createdAt: new Date().toISOString(),
      visitDate: rateVisitDate,
      dinerName: 'Verified Diner',
      dinerMobile: customerPhone ? `+91 ••••• •${customerPhone.replace(/\D/g, '').slice(-4)}` : undefined,
      tableNumber: rateTableNum,
      scores: {
        cleanliness: rateScores.q1,
        staffHygiene: rateScores.q2,
        foodFreshness: rateScores.q3,
        safeWater: rateScores.q4,
        washroom: rateScores.q5
      },
      overallScore: parseFloat(avgScore),
      feedback: rateRemarks.trim() ? `[Visit Date: ${rateVisitDate}] ${rateRemarks.trim()}` : `Visit Date: ${rateVisitDate}`,
      verifiedDineIn: true,
      responseRequested: wantsFeedback,
      customerEmail: wantsFeedback && dinerEmail.trim() ? dinerEmail.trim() : (customerEmail || undefined),
      customerPhone: customerPhone ? `+91 ••••• •${customerPhone.replace(/\D/g, '').slice(-4)}` : undefined
    };

    const isUnclaimed = ratingModalRestaurant.status === 'UNCLAIMED' || !ratingModalRestaurant.status;

    try {
      await fetch('/api/v1/customer-feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          outletId: ratingModalRestaurant.id,
          outletName: ratingModalRestaurant.name,
          restaurantId: ratingModalRestaurant.id,
          restaurantName: ratingModalRestaurant.name,
          tableNumber: rateTableNum,
          visitDate: rateVisitDate,
          scores: {
            cleanliness: rateScores.q1,
            staffHygiene: rateScores.q2,
            foodFreshness: rateScores.q3,
            safeWater: rateScores.q4,
            washroom: rateScores.q5
          },
          overallScore: parseFloat(avgScore),
          feedback: rateRemarks.trim() ? `[Visit Date: ${rateVisitDate}] ${rateRemarks.trim()}` : `Visit Date: ${rateVisitDate}`,
          dinerName: 'Verified Diner',
          customerName: 'Verified Diner',
          customerEmail: wantsFeedback && dinerEmail.trim() ? dinerEmail.trim() : (customerEmail || undefined),
          customerPhone: effectivePhone || undefined,
          dinerMobile: effectivePhone || undefined,
          responseRequested: wantsFeedback,
          isUnclaimed,
          claimUrl: isUnclaimed ? `https://foodsafe365.in/claim/${ratingModalRestaurant.id}` : undefined
        })
      });
    } catch (apiErr) {
      console.warn('[Landing] Non-fatal rating API post:', apiErr);
    }

    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem(PHASE1_STORAGE_KEY);
        const state: AppPhase1State = raw ? JSON.parse(raw) : {};
        state.dinerRatings = [newRating, ...(state.dinerRatings || [])];

        const newEvent: AuditTrailEvent = {
          id: `event-${Date.now()}`,
          at: new Date().toISOString(),
          type: 'Customer Food-Safety Feedback Received',
          detail: `Customer at ${rateTableNum} submitted feedback (${avgScore}/5★) for ${ratingModalRestaurant.name}.`,
          status: 'customer_feedback'
        };
        state.timeline = [newEvent, ...(state.timeline || [])];

        localStorage.setItem(PHASE1_STORAGE_KEY, JSON.stringify(state));
        window.dispatchEvent(new Event('foodsaf365:update'));
      } catch {}

      const existing = JSON.parse(localStorage.getItem('foodsafe365_diner_ratings') || '[]');
      const updated = [newRating, ...existing];
      localStorage.setItem('foodsafe365_diner_ratings', JSON.stringify(updated));
      setStoredRatings(updated);
      localStorage.setItem('foodsafe365_outlet_id', ratingModalRestaurant.id);
      window.dispatchEvent(new CustomEvent('foodsafe-rating-submitted'));
    }

    setIsSubmittingRating(false);
    setRatingConfirmation({
      restaurantId: ratingModalRestaurant.id,
      restaurantName: ratingModalRestaurant.name,
      score: avgScore,
      table: rateTableNum,
      visitDate: rateVisitDate,
      wantsFeedback,
      email: wantsFeedback && dinerEmail.trim() ? dinerEmail.trim() : (customerEmail || undefined),
      isUnclaimed
    });

    showToast(`⭐ Thank you! Your food-safety rating for ${ratingModalRestaurant.name} has been shared.`);
  }

  function handleAddRestaurant(e: React.FormEvent) {
    e.preventDefault();
    const finalName = newRestName.trim() || 'My Favorite Kitchen';
    setAddError('');

    const slug = finalName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const cityName = newRestCity.charAt(0).toUpperCase() + newRestCity.slice(1);
    const newRest: RestaurantItem = {
      id: slug,
      name: finalName,
      city: newRestCity,
      location: newRestLocation.trim() ? `${newRestLocation.trim()}, ${cityName}` : cityName,
      tableCode: newRestTable.trim() || 'Table QR #01',
      cuisine: newRestCuisine.trim() || 'Dine-In & Delivery',
      category: 'fine_dine',
      badge: 'FOODSAFE DIRECTORY LISTING',
      score: '5.0',
      reviews: 0,
      lastCheck: 'Just Now',
      signals: {
        cold: { title: 'Cold < 5°C', subtitle: 'Storage Verified' },
        medical: { title: '100% Medical', subtitle: 'Staff Certified' },
        pest: { title: 'Pest Safe', subtitle: 'Inspected' }
      }
    };

    const updated = [newRest, ...customRestaurants];
    setCustomRestaurants(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem('foodsafe365_custom_restaurants', JSON.stringify(updated));
    }

    setSearchQuery(newRest.name);
    setShowAddModal(false);
    showToast(`🎉 "${newRest.name}" added to FoodSafe365!`);
  }

  const allRestaurants = useMemo(() => {
    return [...customRestaurants, ...POPULAR_RESTAURANTS];
  }, [customRestaurants]);

  // Actually Rated Restaurants list aggregated from live storedRatings
  const actuallyRatedList = useMemo(() => {
    const map = new Map<string, {
      outletId: string;
      name: string;
      city: string;
      location: string;
      ratings: number[];
      avgScore: string;
      reviewCount: number;
      latestComment?: string;
      restaurantObj: RestaurantItem;
    }>();

    storedRatings.forEach(r => {
      const oid = r.outletId || r.id;
      const matched = allRestaurants.find(rest => rest.id === oid);
      const fallbackObj: RestaurantItem = {
        id: oid,
        name: r.outletName || oid.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
        city: 'mumbai',
        location: 'Mumbai',
        tableCode: r.tableNumber || 'Table 01',
        cuisine: 'Dine-In',
        badge: 'FOODSAFE DINER RATED',
        score: r.overallScore.toFixed(1),
        reviews: 1,
        lastCheck: 'Today',
        signals: {
          cold: { title: 'Chill Temp ≤ 4°C', subtitle: 'Refrigeration Checked' },
          medical: { title: 'Staff Hygiene', subtitle: 'Grooming Standard' },
          pest: { title: 'Pest Safe', subtitle: 'Kitchen Clean' }
        }
      };

      const restaurantObj = matched || fallbackObj;
      const name = r.outletName || matched?.name || fallbackObj.name;
      const location = matched?.location || fallbackObj.location;
      const city = matched?.city || 'mumbai';

      if (!map.has(oid)) {
        map.set(oid, {
          outletId: oid,
          name,
          city,
          location,
          ratings: [r.overallScore],
          avgScore: r.overallScore.toFixed(1),
          reviewCount: 1,
          latestComment: r.feedback,
          restaurantObj
        });
      } else {
        const item = map.get(oid)!;
        item.ratings.push(r.overallScore);
        const sum = item.ratings.reduce((a, b) => a + b, 0);
        item.avgScore = (sum / item.ratings.length).toFixed(1);
        item.reviewCount = item.ratings.length;
        if (r.feedback) item.latestComment = r.feedback;
      }
    });

    return Array.from(map.values());
  }, [storedRatings, allRestaurants]);

  // Live Food Safety Audit & Rating Platform Metrics
  const platformStats = useMemo(() => {
    const totalRatedOutlets = actuallyRatedList.length;
    const totalCustomerReviews = storedRatings.length;

    // Overall present rating calculated across all verified ratings
    const totalScoreSum = storedRatings.reduce((sum, r) => sum + (Number(r.overallScore) || 0), 0);
    const overallRating = totalCustomerReviews > 0 ? (totalScoreSum / totalCustomerReviews).toFixed(1) : '3.9';

    // FoodSafe365 Operational Status count:
    // "Operational Status - Nil for all"
    // Operational Status verification is displayed ONLY when all 12 critical daily kitchen checks
    // and daily verification logs are maintained. None of the outlets have earned it yet.
    const goldenBadgeCount = 0;

    return {
      totalRestaurants: totalRatedOutlets,
      totalCustomers: totalCustomerReviews.toLocaleString('en-IN'),
      presentRating: overallRating,
      goldenBadgeCount,
      goldenBadgeStatus: 'Nil for all'
    };
  }, [actuallyRatedList, storedRatings]);

  // Compute real ratings with ≥10 rating threshold
  function getRestaurantRealRating(restaurantId: string) {
    const matching = storedRatings.filter(r => r.outletId === restaurantId);
    if (matching.length >= 10) {
      const sum = matching.reduce((acc, curr) => acc + (curr.overallScore || 0), 0);
      const avg = (sum / matching.length).toFixed(1);
      return {
        hasSufficientRatings: true,
        score: avg,
        reviewCount: matching.length
      };
    }
    return {
      hasSufficientRatings: false,
      score: null,
      reviewCount: matching.length
    };
  }

  // Check if restaurant has verified daily kitchen records
  function hasVerifiedKitchenRecords(restaurant: RestaurantItem): boolean {
    return Boolean(
      restaurant.lastCheck &&
      restaurant.lastCheck.toLowerCase().includes('today') &&
      restaurant.signals?.cold?.title
    );
  }

  // Filter restaurants across India & Search
  const filteredRestaurants = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();

    return allRestaurants.filter(r => {
      const loc = r.location.toLowerCase();
      const city = r.city.toLowerCase();

      // Pan-India & City Filter
      if (selectedArea === 'mumbai') {
        if (city !== 'mumbai' && !loc.includes('mumbai')) return false;
      } else if (selectedArea === 'delhi') {
        if (city !== 'delhi' && !loc.includes('delhi') && !loc.includes('noida') && !loc.includes('gurugram')) return false;
      } else if (selectedArea === 'bengaluru') {
        if (city !== 'bengaluru' && !loc.includes('bengaluru') && !loc.includes('bangalore')) return false;
      } else if (selectedArea === 'kolkata') {
        if (city !== 'kolkata' && !loc.includes('kolkata')) return false;
      } else if (selectedArea === 'other') {
        if (city === 'mumbai' || city === 'delhi' || city === 'bengaluru' || city === 'kolkata') return false;
      }
      // 'all': Displays all restaurants across India without exclusion

      // Search Query
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.location.toLowerCase().includes(q) ||
        r.cuisine.toLowerCase().includes(q) ||
        r.city.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, selectedArea, allRestaurants]);

  // Top 6 vs All Cards
  const displayedRestaurants = showAllCards ? filteredRestaurants : filteredRestaurants.slice(0, 6);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    const q = searchQuery.trim().toLowerCase();
    const cleanQr = q.replace(/^https?:\/\/[^\/]+\/qr\//, '').replace(/^table\s*qr\s*#?/i, '').trim();

    const matched = allRestaurants.find(r =>
      r.name.toLowerCase() === q ||
      r.id.toLowerCase() === q ||
      r.id.toLowerCase() === cleanQr ||
      r.tableCode.toLowerCase() === q ||
      r.tableCode.toLowerCase().includes(cleanQr) ||
      r.name.toLowerCase().includes(q) ||
      r.id.toLowerCase().includes(q)
    );

    if (matched) {
      handleInitiateRating(matched);
      showToast(`🎯 Found ${matched.name}. Opening rating...`);
    }
  }

  function handleQrLookup(qrCodeString: string) {
    const q = qrCodeString.trim().toLowerCase();
    const cleanQr = q.replace(/^https?:\/\/[^\/]+\/qr\//, '').replace(/^table\s*qr\s*#?/i, '').trim();

    const matched = allRestaurants.find(r =>
      r.id.toLowerCase() === q ||
      r.id.toLowerCase() === cleanQr ||
      r.tableCode.toLowerCase() === q ||
      r.tableCode.toLowerCase().includes(cleanQr) ||
      r.name.toLowerCase() === q ||
      r.name.toLowerCase().includes(q)
    );

    if (matched) {
      setShowQrScanModal(false);
      setInputQrCode('');
      setQrSearchError('');
      handleInitiateRating(matched);
      showToast(`🎯 QR Verified: ${matched.name}`);
    } else {
      setQrSearchError(`No restaurant matches QR "${qrCodeString}". Search by restaurant name below.`);
    }
  }

  // Dynamic Headline and Subline based on active mode
  const heroHeadline = activeMode === 'eating_out'
    ? t('landing.heroDiner.headline')
    : t('landing.heroBiz.headline');

  const heroSubline = activeMode === 'eating_out'
    ? t('landing.heroDiner.subline')
    : t('landing.heroBiz.subline');

  const INTRO_SLIDES = [
    {
      step: 1,
      badge: 'WELCOME TO FOODSAFE365',
      icon: '🛡️',
      accent: '#059669',
      title: 'How Do You Know a Kitchen Is Safe Without Going Inside?',
      subtitle: 'Bridging Diners, Commercial Kitchens & Verified Service Partners',
      points: [
        'A customer sitting at a table cannot see inside a closed restaurant kitchen — so customers never guess internal kitchen hygiene.',
        'Instead, Customers rate what they directly experience at the table and how their stomach feels the same day or the next day.',
        'Inside the kitchen, Restaurants & Clubs log 12 Critical Daily Checks (cold storage, cooking temp, oil TPC, FIFO & pest control) — and any customer illness report automatically flags those internal checks!'
      ]
    },
    {
      step: 2,
      badge: 'FOR CUSTOMERS & DINERS',
      icon: '🍽️',
      accent: '#0284c7',
      title: 'Rate a Restaurant or Club — Same Day or the Next Day',
      subtitle: 'Your real dining & post-meal digestive feedback goes straight to the restaurant',
      points: [
        'Rate at the Table: Clean cutlery/plates, server hygiene, whether hot food arrived piping hot & fresh without reused-oil smell, and safe drinking water.',
        'Rate the Next Day (with Date of Visit): Often stomach upset, loose motion, or vomiting happens the next day due to poor storage or temperature abuse. Select your Date of Visit and log it anytime.',
        'Direct Dispatch: Your rating is immediately emailed & SMSed to the restaurant/club management to trigger corrective action.'
      ]
    },
    {
      step: 3,
      badge: 'FOR RESTAURANTS, CLUBS & GROCERY STORES',
      icon: '🌡️',
      accent: '#047857',
      title: '12 Critical Daily Checks for FSSAI Schedule 4 Readiness',
      subtitle: 'Built for busy kitchens — only the 12 critical checks, zero 29-check bloat',
      points: [
        '12 Critical Daily Checks: Receiving fresh ration temp, Cold storage (<5°C), Deep freezer (<−18°C) & Thawing, Cooking core temp (≥75°C), Hot holding (≥65°C) & Blast chilling, FIFO & Expired rations, Cooking oil TPC meter (≤25%), Raw/Cooked segregation, Potable water/ice, Pest control, Medical fitness (Form 1A), and General Hygiene.',
        'AI Agent + Manual Flexibility: Record checks manually or auto-draft via BLE probes, oil TPC meters & OCR — always with human manager sign-off.',
        'Public Operational Status: Showcase completed checks, manager reviews, and resolved actions transparently.'
      ]
    },
    {
      step: 4,
      badge: 'FOR SERVICE PROVIDERS',
      icon: '🛠️',
      accent: '#7c3aed',
      title: 'Help Restaurants & Stores Resolve Food-Safety Gaps',
      subtitle: 'Connect directly with kitchens when maintenance or compliance needs arise',
      points: [
        'Direct Kitchen Demand: When a kitchen check flags a warm chiller, pest sighting, water filter issue, or deep-cleaning need, managers can request a verified partner in 1 click.',
        '8 Specialized Categories: Commercial refrigeration repair, pest control, NABL water & food testing labs, RUCO used cooking oil collection, deep cleaning, equipment calibration, medical camps (Form 1A), and FoSTaC training.',
        'Zero Middlemen: Receive direct service inquiries from restaurants, clubs, and grocery stores in your city.'
      ]
    },
    {
      step: 5,
      badge: 'GET STARTED IN 30 SECONDS',
      icon: '🚀',
      accent: '#059669',
      title: 'Choose How You Want to Use FoodSafe365 Today',
      subtitle: 'One independent platform for Diners, Food Businesses & Service Partners',
      points: [
        '🍽️ Customers: Search any restaurant or club in Mumbai & across India to rate today’s meal or a previous visit.',
        '🏪 Restaurants, Clubs & Grocery Stores: Onboard in 60 seconds and start your 12 Critical Daily Checks.',
        '🛠️ Service Providers: Register your company to support restaurants with refrigeration, pest control, testing & audits.'
      ]
    }
  ];

  return (
    <main style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#F8FAF6', width: '100%', maxWidth: '100vw', overflowX: 'clip' }}>
      {/* Clean Global Header */}
      <GlobalHeader />

      {/* ========================================================================= */}
      {/* 5-SLIDE WELCOME / INTRO CAROUSEL MODAL (App & Web Launch + Skip Button)   */}
      {/* ========================================================================= */}
      {showIntroSlides && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.78)',
            backdropFilter: 'blur(6px)',
            zIndex: 10000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16
          }}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: 24,
              maxWidth: 580,
              width: '100%',
              overflow: 'hidden',
              boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.55)',
              border: '1.5px solid #cbd5e1',
              display: 'flex',
              flexDirection: 'column',
              maxHeight: '92vh'
            }}
          >
            {/* Top Bar with Slide Count & Prominent SKIP Button */}
            <div
              style={{
                background: 'linear-gradient(135deg, #0F2922 0%, #064E3B 100%)',
                padding: '16px 22px',
                color: '#ffffff',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span
                  style={{
                    background: 'rgba(16, 185, 129, 0.25)',
                    color: '#6ee7b7',
                    border: '1px solid rgba(16, 185, 129, 0.4)',
                    padding: '3px 10px',
                    borderRadius: 999,
                    fontSize: 11,
                    fontWeight: 800,
                    letterSpacing: '0.05em'
                  }}
                >
                  SLIDE {introSlideIndex + 1} OF {INTRO_SLIDES.length}
                </span>
                <span style={{ fontSize: 12, color: '#cbd5e1', fontWeight: 600 }}>
                  {INTRO_SLIDES[introSlideIndex].badge}
                </span>
              </div>

              <button
                type="button"
                onClick={dismissIntroSlides}
                style={{
                  background: 'rgba(255, 255, 255, 0.16)',
                  color: '#ffffff',
                  border: '1px solid rgba(255, 255, 255, 0.3)',
                  borderRadius: 999,
                  padding: '5px 14px',
                  fontSize: 12.5,
                  fontWeight: 800,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4
                }}
              >
                <span>Skip</span>
                <ArrowRight size={13} />
              </button>
            </div>

            {/* Slide Body */}
            <div style={{ padding: '26px 26px 20px', overflowY: 'auto', flex: 1 }}>
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 16,
                  background: '#ecfdf5',
                  border: '1.5px solid #a7f3d0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 28,
                  marginBottom: 14
                }}
              >
                {INTRO_SLIDES[introSlideIndex].icon}
              </div>

              <h2
                style={{
                  fontSize: 'clamp(20px, 3.5vw, 24px)',
                  fontWeight: 900,
                  color: '#0F2922',
                  margin: '0 0 6px',
                  lineHeight: 1.25
                }}
              >
                {INTRO_SLIDES[introSlideIndex].title}
              </h2>
              <p
                style={{
                  fontSize: 14,
                  fontWeight: 700,
                  color: INTRO_SLIDES[introSlideIndex].accent,
                  margin: '0 0 18px',
                  lineHeight: 1.4
                }}
              >
                {INTRO_SLIDES[introSlideIndex].subtitle}
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {INTRO_SLIDES[introSlideIndex].points.map((pt, i) => (
                  <div
                    key={i}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 10,
                      background: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      borderRadius: 12,
                      padding: '12px 14px',
                      fontSize: 13.5,
                      color: '#1e293b',
                      lineHeight: 1.5
                    }}
                  >
                    <CheckCircle2
                      size={18}
                      style={{ color: INTRO_SLIDES[introSlideIndex].accent, flexShrink: 0, marginTop: 2 }}
                    />
                    <span>{pt}</span>
                  </div>
                ))}
              </div>

              {/* Quick Role Buttons on Final Slide (Slide 5) */}
              {introSlideIndex === INTRO_SLIDES.length - 1 && (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
                    gap: 10,
                    marginTop: 18
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setActiveMode('eating_out');
                      dismissIntroSlides();
                    }}
                    style={{
                      padding: '11px 12px',
                      borderRadius: 10,
                      border: '1.5px solid #059669',
                      background: '#ecfdf5',
                      color: '#065f46',
                      fontWeight: 800,
                      fontSize: 12.5,
                      cursor: 'pointer'
                    }}
                  >
                    🍽️ Rate a Restaurant / Club
                  </button>
                  <Link
                    href="/onboarding"
                    onClick={dismissIntroSlides}
                    style={{
                      padding: '11px 12px',
                      borderRadius: 10,
                      border: '1.5px solid #0284c7',
                      background: '#f0f9ff',
                      color: '#0369a1',
                      fontWeight: 800,
                      fontSize: 12.5,
                      textDecoration: 'none',
                      textAlign: 'center'
                    }}
                  >
                    🏪 Onboard Restaurant / Club
                  </Link>
                  <Link
                    href="/providers"
                    onClick={dismissIntroSlides}
                    style={{
                      padding: '11px 12px',
                      borderRadius: 10,
                      border: '1.5px solid #7c3aed',
                      background: '#f5f3ff',
                      color: '#5b21b6',
                      fontWeight: 800,
                      fontSize: 12.5,
                      textDecoration: 'none',
                      textAlign: 'center'
                    }}
                  >
                    🛠️ Service Providers
                  </Link>
                </div>
              )}

              {/* Downloadable Instagram Post Slides (1080x1080 PNG) */}
              <div
                style={{
                  marginTop: 16,
                  paddingTop: 12,
                  borderTop: '1px dashed #cbd5e1',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 8
                }}
              >
                <a
                  href={`/instagram/instagram_slide_${introSlideIndex + 1}.png`}
                  download={`FoodSafe365_Instagram_Slide_${introSlideIndex + 1}.png`}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    fontSize: 12,
                    fontWeight: 800,
                    color: '#047857',
                    background: '#ecfdf5',
                    border: '1px solid #a7f3d0',
                    padding: '6px 12px',
                    borderRadius: 8,
                    textDecoration: 'none'
                  }}
                >
                  <span>📸 Download Slide {introSlideIndex + 1} for Instagram (1080×1080 PNG)</span>
                </a>
                <button
                  type="button"
                  onClick={() => {
                    [1, 2, 3, 4, 5].forEach((n, idx) => {
                      setTimeout(() => {
                        const a = document.createElement('a');
                        a.href = `/instagram/instagram_slide_${n}.png`;
                        a.download = `FoodSafe365_Instagram_Slide_${n}.png`;
                        document.body.appendChild(a);
                        a.click();
                        document.body.removeChild(a);
                      }, idx * 250);
                    });
                  }}
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    color: '#334155',
                    background: '#f1f5f9',
                    border: '1px solid #cbd5e1',
                    padding: '6px 12px',
                    borderRadius: 8,
                    cursor: 'pointer'
                  }}
                >
                  ⬇️ Download All 5 Instagram PNGs
                </button>
              </div>
            </div>

            {/* Bottom Navigation Bar: Dots + Back / Next / Start */}
            <div
              style={{
                padding: '14px 24px',
                background: '#f8fafc',
                borderTop: '1px solid #e2e8f0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12
              }}
            >
              {/* Slide Dots */}
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                {INTRO_SLIDES.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`Go to slide ${idx + 1}`}
                    onClick={() => setIntroSlideIndex(idx)}
                    style={{
                      width: introSlideIndex === idx ? 24 : 8,
                      height: 8,
                      borderRadius: 999,
                      border: 'none',
                      background: introSlideIndex === idx ? '#059669' : '#cbd5e1',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      padding: 0
                    }}
                  />
                ))}
              </div>

              {/* Back & Next / Get Started Buttons */}
              <div style={{ display: 'flex', gap: 8 }}>
                {introSlideIndex > 0 && (
                  <button
                    type="button"
                    onClick={() => setIntroSlideIndex(prev => prev - 1)}
                    style={{
                      padding: '9px 16px',
                      borderRadius: 10,
                      border: '1px solid #cbd5e1',
                      background: '#ffffff',
                      color: '#334155',
                      fontSize: 13,
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    ← Back
                  </button>
                )}

                {introSlideIndex < INTRO_SLIDES.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setIntroSlideIndex(prev => prev + 1)}
                    style={{
                      padding: '9px 20px',
                      borderRadius: 10,
                      border: 'none',
                      background: '#059669',
                      color: '#ffffff',
                      fontSize: 13.5,
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6
                    }}
                  >
                    <span>Next</span>
                    <ArrowRight size={15} />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={dismissIntroSlides}
                    style={{
                      padding: '9px 22px',
                      borderRadius: 10,
                      border: 'none',
                      background: '#059669',
                      color: '#ffffff',
                      fontSize: 13.5,
                      fontWeight: 800,
                      cursor: 'pointer'
                    }}
                  >
                    Enter FoodSafe365 →
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* HERO SECTION: Understandable in 5 seconds */}
      <section style={{
        background: 'linear-gradient(180deg, #FFFFFF 0%, #F1F5F0 100%)',
        borderBottom: '1px solid #E2E8F0',
        paddingTop: 'clamp(28px, 4vw, 42px)',
        paddingBottom: 'clamp(28px, 4vw, 36px)',
        paddingLeft: 16,
        paddingRight: 16
      }}>
        <div style={{ maxWidth: 780, margin: '0 auto', textAlign: 'center' }}>
          {/* Quick Re-open Pill for the 5-Slide Product Tour */}
          <div style={{ marginBottom: 12 }}>
            <button
              type="button"
              onClick={() => {
                setIntroSlideIndex(0);
                setShowIntroSlides(true);
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                background: '#ecfdf5',
                color: '#047857',
                border: '1px solid #a7f3d0',
                borderRadius: 999,
                padding: '5px 14px',
                fontSize: 12,
                fontWeight: 800,
                cursor: 'pointer'
              }}
            >
              <span>▶ How FoodSafe365 Works for Customers, Restaurants &amp; Service Providers (5 Slides)</span>
            </button>
          </div>
          {/* Dynamic Main Headline */}
          <h1 style={{
            fontSize: 'clamp(26px, 5.2vw, 40px)',
            lineHeight: 1.18,
            fontWeight: 900,
            color: '#0F2922',
            margin: '0 0 10px',
            letterSpacing: '-0.025em'
          }}>
            {heroHeadline}
          </h1>

          {/* Dynamic Subline */}
          <p style={{
            fontSize: 'clamp(14.5px, 2.6vw, 17.5px)',
            color: '#475569',
            margin: '0 auto 24px',
            maxWidth: 620,
            lineHeight: 1.45,
            fontWeight: 500
          }}>
            {heroSubline}
          </p>

          {/* TWO LARGE PRIMARY ACTION BUTTONS */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: 12,
            maxWidth: 540,
            margin: '0 auto 24px'
          }}>
            {/* Action 1: Diner */}
            <button
              type="button"
              onClick={() => {
                setActiveMode('eating_out');
                const el = document.getElementById('search-strip');
                if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 10,
                minHeight: 52,
                padding: '14px 20px',
                borderRadius: 14,
                fontSize: 15.5,
                fontWeight: 800,
                cursor: 'pointer',
                order: 2,
                border: activeMode === 'eating_out' ? '2.5px solid #059669' : '1.5px solid #CBD5E1',
                background: activeMode === 'eating_out' ? '#059669' : '#FFFFFF',
                color: activeMode === 'eating_out' ? '#FFFFFF' : '#0F2922',
                boxShadow: activeMode === 'eating_out' ? '0 6px 20px rgba(5, 150, 105, 0.28)' : '0 2px 6px rgba(0,0,0,0.03)',
                transition: 'all 0.15s ease'
              }}
            >
              <span style={{ fontSize: 19 }}>🍽️</span>
              <span>{t('landing.eatingOut')}</span>
            </button>

            {/* Action 2: Food Business */}
            <button
              type="button"
              onClick={() => {
                setActiveMode('food_business');
                const el = document.getElementById('business-picker');
                if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 10,
                minHeight: 52,
                padding: '14px 20px',
                borderRadius: 14,
                fontSize: 15.5,
                fontWeight: 800,
                cursor: 'pointer',
                order: 1,
                border: activeMode === 'food_business' ? '2.5px solid #0F2922' : '1.5px solid #CBD5E1',
                background: activeMode === 'food_business' ? '#0F2922' : '#FFFFFF',
                color: activeMode === 'food_business' ? '#FFFFFF' : '#0F2922',
                boxShadow: activeMode === 'food_business' ? '0 6px 20px rgba(15, 41, 34, 0.28)' : '0 2px 6px rgba(0,0,0,0.03)',
                transition: 'all 0.15s ease'
              }}
            >
              <span style={{ fontSize: 19 }}>🏪</span>
              <span>{t('landing.foodBusiness')}</span>
            </button>
          </div>

          {/* CATCHY DUAL PERSPECTIVE VALUE PROP: Customer & Restaurant Manager */}
          <div style={{
            background: 'linear-gradient(135deg, #FFFFFF 0%, #F8FAFC 100%)',
            border: '1.5px solid #E2E8F0',
            borderRadius: 18,
            padding: '14px 18px',
            boxShadow: '0 4px 16px rgba(0, 0, 0, 0.04)',
            maxWidth: 780,
            margin: '0 auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: 14,
            textAlign: 'left'
          }}>
            {/* Perspective A: As Customer */}
            <div
              onClick={() => {
                setActiveMode('eating_out');
                const input = document.getElementById('search-input');
                if (input) {
                  input.focus();
                  input.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                cursor: 'pointer',
                padding: '12px 14px',
                borderRadius: 14,
                background: '#FFFFFF',
                border: '1px solid #E2E8F0',
                order: 2,
                boxShadow: '0 2px 6px rgba(0,0,0,0.02)',
                transition: 'all 0.15s ease'
              }}
              title="Click to search and rate restaurant hygiene"
            >
              <div style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                background: 'rgba(5, 150, 105, 0.12)',
                color: '#059669',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                fontSize: 22
              }}>
                ⭐
              </div>
              <div style={{ flex: 1 }}>
                <span style={{
                  display: 'inline-block',
                  fontSize: 10.5,
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  color: '#059669',
                  background: 'rgba(5, 150, 105, 0.1)',
                  padding: '2px 8px',
                  borderRadius: 6,
                  marginBottom: 3
                }}>
                  As a Customer
                </span>
                <strong style={{ display: 'block', fontSize: 14.5, color: '#0F2922', fontWeight: 800, lineHeight: 1.25 }}>
                  Tell a kitchen what you noticed
                </strong>
                <span style={{ fontSize: 11.5, color: '#64748B', display: 'block', marginTop: 2 }}>
                  See daily checks and share feedback in seconds →
                </span>
              </div>
            </div>

            {/* Perspective B: As Restaurant Manager */}
            <div
              onClick={() => {
                setActiveMode('food_business');
                const picker = document.getElementById('business-picker');
                if (picker) {
                  picker.scrollIntoView({ behavior: 'smooth', block: 'start' });
                } else {
                  window.location.href = '/login';
                }
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                cursor: 'pointer',
                padding: '12px 14px',
                borderRadius: 14,
                background: '#FFFFFF',
                order: 1,
                border: '1px solid #FEF08A',
                boxShadow: '0 2px 8px rgba(234, 179, 8, 0.08)',
                transition: 'all 0.15s ease'
              }}
              title="Click to manage kitchen and display the golden FoodSafe365 badge"
            >
              <div style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                background: 'linear-gradient(135deg, #FEF08A 0%, #FDE047 100%)',
                color: '#854D0E',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                fontSize: 22,
                boxShadow: '0 2px 6px rgba(202, 138, 4, 0.2)'
              }}>
                🏆
              </div>
              <div style={{ flex: 1 }}>
                <span style={{
                  display: 'inline-block',
                  fontSize: 10.5,
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  color: '#854D0E',
                  background: '#FEF9C3',
                  padding: '2px 8px',
                  borderRadius: 6,
                  marginBottom: 3
                }}>
                  As a Restaurant Owner
                </span>
                <strong style={{ display: 'block', fontSize: 14.5, color: '#0F2922', fontWeight: 800, lineHeight: 1.25 }}>
                  Run your daily kitchen check
                </strong>
                <span style={{ fontSize: 11.5, color: '#64748B', display: 'block', marginTop: 2 }}>
                  Check, fix and record every day, in 5 minutes →
                </span>
              </div>
            </div>
          </div>

          {/* Direct Pathway to Verified Service Providers */}
          <div style={{
            maxWidth: 780,
            margin: '14px auto 0',
            padding: '12px 18px',
            background: 'linear-gradient(135deg, #FFFFFF 0%, #F0FDF4 100%)',
            border: '1.5px solid #A7F3D0',
            borderRadius: 14,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
            boxShadow: '0 2px 8px rgba(5, 150, 105, 0.05)',
            textAlign: 'left'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 22 }}>🏢</span>
              <div>
                <strong style={{ display: 'block', fontSize: 13.5, color: '#065F46', fontWeight: 800 }}>
                  Need Accredited Hygiene &amp; Compliance Partners?
                </strong>
                <span style={{ fontSize: 12, color: '#475569' }}>
                  Explore verified FoSTaC training &amp; hygiene auditors (incl. Ashvamegha Solutions), HACCP video training, NABL water testing labs, pest control, and cold-chain technicians.
                </span>
              </div>
            </div>
            <Link
              href="/providers"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                background: '#059669',
                color: '#ffffff',
                fontSize: 12.5,
                fontWeight: 800,
                padding: '8px 14px',
                borderRadius: 8,
                textDecoration: 'none',
                whiteSpace: 'nowrap',
                boxShadow: '0 2px 6px rgba(5, 150, 105, 0.25)'
              }}
            >
              <span>View Service Providers</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>

      {/* BRANCH A: EATING OUT (Search, Pilot Filters, 3-State Cards) */}
      {activeMode === 'eating_out' && (
        <section id="search-strip" style={{
          maxWidth: 960,
          margin: '0 auto',
          width: '100%',
          padding: '24px 16px 48px',
          scrollMarginTop: 80
        }}>
          {/* Search Bar & Scan Button */}
          <form onSubmit={handleSearchSubmit} style={{
            background: '#FFFFFF',
            border: '2px solid #CBD5E1',
            borderRadius: 16,
            padding: '8px 12px',
            boxShadow: '0 6px 20px rgba(0, 0, 0, 0.05)',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            marginBottom: 16
          }}>
            <Search size={22} color="#059669" style={{ flexShrink: 0 }} />
            <input
              id="search-input"
              type="text"
              placeholder={t('landing.searchPlaceholder')}
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              style={{
                border: 'none',
                outline: 'none',
                fontSize: 15.5,
                width: '100%',
                color: '#0F172A',
                background: 'transparent',
                fontWeight: 500
              }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: 16,
                  color: '#94A3B8',
                  cursor: 'pointer',
                  padding: 4
                }}
              >
                ✕
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setShowQrScanModal(true);
                setInputQrCode('');
                setQrSearchError('');
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                background: 'rgba(16, 185, 129, 0.1)',
                border: '1px solid rgba(16, 185, 129, 0.3)',
                color: '#059669',
                padding: '9px 14px',
                borderRadius: 12,
                fontSize: 13,
                fontWeight: 700,
                cursor: 'pointer',
                flexShrink: 0,
                whiteSpace: 'nowrap'
              }}
            >
              <QrCode size={16} />
              <span>{t('landing.scanQr')}</span>
            </button>
          </form>

          {/* LIVE AUDIT & RATING METRICS STRIP: Number of rated restaurants, customers, present rating, and Golden Badge status */}
          {SHOW_PUBLIC_RATINGS_PANEL && (
          <div style={{
            marginTop: 4,
            marginBottom: 16,
            background: 'linear-gradient(135deg, #FFFFFF 0%, #F0FDF4 100%)',
            border: '1.5px solid #86EFAC',
            borderRadius: 16,
            padding: '16px 20px',
            boxShadow: '0 4px 14px rgba(5, 150, 105, 0.06)'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 8,
              borderBottom: '1px solid rgba(16, 185, 129, 0.2)',
              paddingBottom: 10,
              marginBottom: 12
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 18 }}>📊</span>
                <span style={{ fontSize: 13, fontWeight: 800, color: '#065F46', letterSpacing: '0.02em', textTransform: 'uppercase' }}>
                  Live Food-Safety Rating &amp; Compliance Audit Metrics
                </span>
              </div>
              <span style={{
                fontSize: 11,
                fontWeight: 700,
                color: '#059669',
                background: 'rgba(16, 185, 129, 0.15)',
                padding: '3px 8px',
                borderRadius: 999
              }}>
                ● Updated Live
              </span>
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
              gap: 12,
              textAlign: 'left'
            }}>
              {/* Metric 1: Restaurants Rated Till Date */}
              <div style={{
                background: '#FFFFFF',
                border: '1px solid #E2E8F0',
                borderRadius: 12,
                padding: '10px 14px',
                display: 'flex',
                alignItems: 'center',
                gap: 10
              }}>
                <div style={{
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  background: 'rgba(5, 150, 105, 0.12)',
                  color: '#059669',
                  display: 'grid',
                  placeItems: 'center',
                  fontSize: 18,
                  flexShrink: 0
                }}>
                  🍽️
                </div>
                <div>
                  <div style={{ fontSize: 11, color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>
                    Restaurants Rated
                  </div>
                  <div style={{ fontSize: 17, fontWeight: 900, color: '#0F2922' }}>
                    {platformStats.totalRestaurants} Outlets
                  </div>
                </div>
              </div>

              {/* Metric 2: Customers Rated Till Date */}
              <div style={{
                background: '#FFFFFF',
                border: '1px solid #E2E8F0',
                borderRadius: 12,
                padding: '10px 14px',
                display: 'flex',
                alignItems: 'center',
                gap: 10
              }}>
                <div style={{
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  background: 'rgba(59, 130, 246, 0.12)',
                  color: '#2563eb',
                  display: 'grid',
                  placeItems: 'center',
                  fontSize: 18,
                  flexShrink: 0
                }}>
                  👥
                </div>
                <div>
                  <div style={{ fontSize: 11, color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>
                    Verified Customers
                  </div>
                  <div style={{ fontSize: 17, fontWeight: 900, color: '#0F2922' }}>
                    {platformStats.totalCustomers} Diners
                  </div>
                </div>
              </div>

              {/* Metric 3: Present Rating */}
              <div style={{
                background: '#FFFFFF',
                border: '1px solid #E2E8F0',
                borderRadius: 12,
                padding: '10px 14px',
                display: 'flex',
                alignItems: 'center',
                gap: 10
              }}>
                <div style={{
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  background: 'rgba(245, 158, 11, 0.12)',
                  color: '#d97706',
                  display: 'grid',
                  placeItems: 'center',
                  fontSize: 18,
                  flexShrink: 0
                }}>
                  ⭐
                </div>
                <div>
                  <div style={{ fontSize: 11, color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>
                    Present Rating
                  </div>
                  <div style={{ fontSize: 17, fontWeight: 900, color: '#0F2922', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <span>{platformStats.presentRating}</span>
                    <span style={{ fontSize: 13, color: '#f59e0b' }}>★★★★☆</span>
                  </div>
                </div>
              </div>

              {/* Metric 4: Operational Status Display */}
              <div style={{
                background: '#FFFFFF',
                border: '1.5px solid #CBD5E1',
                borderRadius: 12,
                padding: '10px 14px',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.04)'
              }}>
                <div style={{
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  background: 'linear-gradient(135deg, #ECFDF5 0%, #D1FAE5 100%)',
                  color: '#065F46',
                  display: 'grid',
                  placeItems: 'center',
                  fontSize: 18,
                  flexShrink: 0,
                  boxShadow: '0 2px 4px rgba(5, 150, 105, 0.15)'
                }}>
                  🛡️
                </div>
                <div>
                  <div style={{ fontSize: 11, color: '#047857', fontWeight: 800, textTransform: 'uppercase' }}>
                    Operational Status
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 800, color: '#DC2626', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <span>Nil for all</span>
                    <span style={{ fontSize: 11, color: '#64748B', fontWeight: 600 }}>(0 Audits Logged)</span>
                  </div>
                </div>
              </div>
            </div>

            {/* MANDATORY STATUTORY DISCLAIMER */}
            <div style={{
              marginTop: 12,
              padding: '8px 12px',
              background: '#F8FAF6',
              border: '1px solid #E2E8F0',
              borderRadius: 8,
              fontSize: 11.5,
              color: '#64748B',
              lineHeight: 1.45
            }}>
              <strong>Notice &amp; Disclaimer:</strong> Ratings are submitted directly by verified diners based on table/dining observations. FoodSafe365 is an independent digital food-safety management platform. Its operational status is not an FSSAI certification, statutory inspection or guarantee of food safety.
            </div>

            {/* ACTUALLY RATED RESTAURANTS FEED (Updates dynamically on any rating) */}
            <div style={{
              marginTop: 14,
              paddingTop: 12,
              borderTop: '1px solid rgba(16, 185, 129, 0.2)'
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 8,
                marginBottom: 12
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: 15 }}>📋</span>
                  <span style={{ fontSize: 13, fontWeight: 800, color: '#0F2922' }}>
                    Actually Rated Restaurants Till Date ({actuallyRatedList.length} Outlets)
                  </span>
                </div>
                <span style={{ fontSize: 11.5, color: '#059669', fontWeight: 700, background: 'rgba(16, 185, 129, 0.1)', padding: '2px 8px', borderRadius: 6 }}>
                  ● Live Diners Feed
                </span>
              </div>

              <div style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 10
              }}>
                {actuallyRatedList.map((item) => {
                  const numScore = parseFloat(item.avgScore) || 0;
                  const isLow = numScore <= 2.5;
                  const isMid = numScore > 2.5 && numScore < 4.0;

                  return (
                    <div
                      key={item.outletId}
                      style={{
                        background: '#FFFFFF',
                        border: isLow ? '1.5px solid #FECACA' : '1px solid #E2E8F0',
                        borderRadius: 12,
                        padding: '12px 16px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: 12,
                        boxShadow: '0 2px 6px rgba(0, 0, 0, 0.02)'
                      }}
                    >
                      {/* Left side: Restaurant name, location, ratings & badge */}
                      <div style={{ flex: '1 1 240px', minWidth: 200 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <strong style={{ fontSize: 15, color: '#0F2922', fontWeight: 800 }}>
                            {item.name}
                          </strong>
                          <span style={{
                            fontSize: 11,
                            color: '#64748B',
                            background: '#F1F5F9',
                            padding: '2px 8px',
                            borderRadius: 6,
                            fontWeight: 600
                          }}>
                            📍 {item.location}
                          </span>
                        </div>

                        {/* Ratings pill & Golden Badge */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 5, flexWrap: 'wrap' }}>
                          <span style={{
                            fontSize: 12,
                            fontWeight: 800,
                            color: isLow ? '#DC2626' : isMid ? '#D97706' : '#059669',
                            background: isLow ? '#FEF2F2' : isMid ? '#FEF3C7' : '#ECFDF5',
                            border: `1px solid ${isLow ? '#FECACA' : isMid ? '#FDE68A' : '#A7F3D0'}`,
                            padding: '3px 9px',
                            borderRadius: 6,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4
                          }}>
                            ★ {item.avgScore}
                            <span style={{ fontSize: 11, fontWeight: 600, color: '#64748B' }}>
                              ({item.reviewCount} {item.reviewCount === 1 ? 'rating' : 'ratings'}{item.ratings.length > 1 ? `: ${item.ratings.join('/')}` : ''})
                            </span>
                          </span>

                          <span style={{
                            fontSize: 11.5,
                            fontWeight: 700,
                            color: '#64748B',
                            background: '#F8FAFC',
                            border: '1px solid #E2E8F0',
                            padding: '3px 9px',
                            borderRadius: 6
                          }}>
                            🛡️ Operational Status: <span style={{ color: '#DC2626', fontWeight: 800 }}>Nil</span>
                          </span>
                        </div>

                        {/* Customer feedback / comment if present */}
                        {item.latestComment && (
                          <div style={{
                            marginTop: 6,
                            fontSize: 12,
                            color: isLow ? '#B91C1C' : '#475569',
                            fontStyle: 'italic',
                            background: isLow ? '#FEF2F2' : '#F8FAFC',
                            padding: '4px 10px',
                            borderRadius: 6,
                            borderLeft: `3px solid ${isLow ? '#EF4444' : '#94A3B8'}`
                          }}>
                            {isLow ? '⚠️ ' : '💬 '}&ldquo;{item.latestComment}&rdquo;
                          </div>
                        )}
                      </div>

                      {/* Right side: Interactive action buttons */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                        <button
                          type="button"
                          onClick={() => handleOpenRating(item.restaurantObj)}
                          style={{
                            background: '#059669',
                            color: '#FFFFFF',
                            border: 'none',
                            padding: '8px 14px',
                            borderRadius: 8,
                            fontSize: 12.5,
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            boxShadow: '0 2px 6px rgba(5, 150, 105, 0.2)'
                          }}
                          title={`Rate food safety for ${item.name}`}
                        >
                          <span>⭐</span>
                          <span>Rate</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setPassportModalRestaurant(item.restaurantObj)}
                          style={{
                            background: '#FFFFFF',
                            color: '#0F2922',
                            border: '1px solid #CBD5E1',
                            padding: '8px 14px',
                            borderRadius: 8,
                            fontSize: 12.5,
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5
                          }}
                          title={`View safety inspection log for ${item.name}`}
                        >
                          <span>🛡️</span>
                          <span>Audit Log</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
          )}

          {/* If user has not typed in search, keep page clean at search bar without example restaurant cards */}
          {!searchQuery.trim() ? (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 12,
              padding: '16px 20px',
              background: '#FFFFFF',
              borderRadius: 14,
              border: '1px solid #E2E8F0',
              marginTop: 4,
              boxShadow: '0 2px 8px rgba(0,0,0,0.02)'
            }}>
              <p style={{ margin: 0, fontSize: 13.5, color: '#64748B', display: 'flex', alignItems: 'center', gap: 8, lineHeight: 1.5 }}>
                <span style={{ fontSize: 18 }}>🔍</span>
                <span>Type any restaurant name above or tap &ldquo;Scan QR&rdquo; to check verified hygiene audits and rate food safety.</span>
              </p>
              <button
                type="button"
                onClick={() => {
                  setNewRestName('');
                  setShowAddModal(true);
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '8px 16px',
                  borderRadius: 9999,
                  fontSize: 13,
                  fontWeight: 700,
                  border: '1.5px dashed #059669',
                  background: 'rgba(16, 185, 129, 0.08)',
                  color: '#059669',
                  cursor: 'pointer',
                  flexShrink: 0,
                  transition: 'all 0.15s ease'
                }}
              >
                <span>➕</span>
                <span>{t('landing.addRestaurant')}</span>
              </button>
            </div>
          ) : (
            <>
              {/* PAN-INDIA CITY FILTER BAR + ONE ADD RESTAURANT ACTION */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 10,
                marginBottom: 20,
                borderBottom: '1px solid #E2E8F0',
                paddingBottom: 14
              }}>
                {/* Filter Pills */}
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {[
                    { id: 'all', label: t('landing.filter.allIndia') },
                    { id: 'mumbai', label: t('landing.filter.mumbai') },
                    { id: 'delhi', label: t('landing.filter.delhi') },
                    { id: 'bengaluru', label: t('landing.filter.bengaluru') },
                    { id: 'kolkata', label: t('landing.filter.kolkata') },
                    { id: 'other', label: t('landing.filter.otherCities') }
                  ].map(f => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        setSelectedArea(f.id as any);
                        setShowAllCards(false);
                      }}
                      style={{
                        minHeight: 36,
                        padding: '6px 14px',
                        borderRadius: 9999,
                        fontSize: 12.5,
                        fontWeight: selectedArea === f.id ? 800 : 600,
                        border: selectedArea === f.id ? '2px solid #059669' : '1.5px solid #CBD5E1',
                        background: selectedArea === f.id ? '#059669' : '#FFFFFF',
                        color: selectedArea === f.id ? '#FFFFFF' : '#334155',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                {/* ONE Add Restaurant Action */}
                <button
                  type="button"
                  onClick={() => {
                    setNewRestName(searchQuery.trim());
                    setShowAddModal(true);
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    minHeight: 36,
                    padding: '6px 14px',
                    borderRadius: 9999,
                    fontSize: 12.5,
                    fontWeight: 700,
                    border: '1.5px dashed #059669',
                    background: 'rgba(16, 185, 129, 0.08)',
                    color: '#059669',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <span>➕</span>
                  <span>{t('landing.addRestaurant')}</span>
                </button>
              </div>

              {/* RESTAURANTS GRID: Tappable cards with 3 clean states and single button */}
              <div
                id="restaurants-grid"
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                  gap: 16,
                  scrollMarginTop: 80
                }}
              >
                {displayedRestaurants.map(r => {
                  const realRating = getRestaurantRealRating(r.id);
                  const hasRecords = hasVerifiedKitchenRecords(r);
                  const isChain = isChainBrand(r);
                  const isUnclaimed = r.status === 'UNCLAIMED' || (!hasRecords && !realRating.hasSufficientRatings);

                  return (
                    <div
                      key={r.id}
                      onClick={() => handleInitiateRating(r)}
                      style={{
                        background: '#FFFFFF',
                        border: hasRecords ? '1.5px solid #A7F3D0' : '1px solid #E2E8F0',
                        borderRadius: 16,
                        padding: '18px 20px',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.03)',
                        cursor: 'pointer',
                        transition: 'transform 0.15s ease, box-shadow 0.15s ease'
                      }}
                    >
                      <div>
                        {/* Header info & Status Pill */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                          <div style={{ maxWidth: '75%' }}>
                            <h3 style={{ margin: '0 0 3px', fontSize: 17, fontWeight: 800, color: '#0F2922' }}>
                              {r.name}
                            </h3>
                            <p style={{ margin: 0, fontSize: 12.5, color: '#64748B', display: 'flex', alignItems: 'center', gap: 4 }}>
                              <MapPin size={12} color="#059669" />
                              <span>{r.location}</span>
                            </p>
                          </div>

                          {/* State Badge */}
                          {hasRecords ? (
                            <span style={{
                              background: 'rgba(16, 185, 129, 0.15)',
                              color: '#047857',
                              border: '1px solid rgba(16, 185, 129, 0.35)',
                              padding: '3px 7px',
                              borderRadius: 6,
                              fontSize: 10.5,
                              fontWeight: 800,
                              flexShrink: 0
                            }}>
                              🛡️ VERIFIED
                            </span>
                          ) : realRating.hasSufficientRatings ? (
                            <div style={{
                              background: '#059669',
                              color: '#FFFFFF',
                              padding: '3px 8px',
                              borderRadius: 6,
                              fontSize: 11.5,
                              fontWeight: 800,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 3,
                              flexShrink: 0
                            }}>
                              <Star size={11} fill="#FFFFFF" />
                              <span>{realRating.score}★</span>
                            </div>
                          ) : (
                            <span style={{
                              fontSize: 10.5,
                              fontWeight: 700,
                              color: '#64748B',
                              background: '#F1F5F9',
                              padding: '3px 7px',
                              borderRadius: 6,
                              flexShrink: 0
                            }}>
                              NEW
                            </span>
                          )}
                        </div>

                        {/* Cuisine tag */}
                        <div style={{ marginBottom: 12 }}>
                          <span style={{ fontSize: 11.5, color: '#64748B', background: '#F8FAF6', padding: '2px 8px', borderRadius: 4, border: '1px solid #E2E8F0' }}>
                            {r.cuisine}
                          </span>
                        </div>

                        {/* 3 VISIBLE STATES BODY */}
                        {hasRecords ? (
                          /* STATE 1: VERIFIED KITCHEN */
                          <div style={{
                            background: '#F0FDF4',
                            border: '1px solid #BBF7D0',
                            borderRadius: 10,
                            padding: '10px 12px',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 5,
                            marginBottom: 16,
                            fontSize: 12,
                            color: '#166534'
                          }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
                              <Check size={14} color="#059669" />
                              <span>Cold Storage: Inspected (≤4°C)</span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
                              <Check size={14} color="#059669" />
                              <span>Staff Health: Form 1A Cleared</span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
                              <Check size={14} color="#059669" />
                              <span>Pest Defense: Inspected</span>
                            </div>
                            <div style={{ fontSize: 10.5, color: '#15803D', marginTop: 2 }}>
                              Checked: {r.lastCheck}
                            </div>
                          </div>
                        ) : realRating.hasSufficientRatings ? (
                          /* STATE 2: RATED BY DINERS (≥10 verified submissions) */
                          <div style={{
                            background: '#F8FAF6',
                            border: '1px solid #E2E8F0',
                            borderRadius: 10,
                            padding: '10px 12px',
                            marginBottom: 16,
                            fontSize: 12,
                            color: '#475569'
                          }}>
                            <div style={{ fontWeight: 700, color: '#0F2922', marginBottom: 2 }}>
                              ⭐ {realRating.score} / 5.0 Food Safety Score
                            </div>
                            <div style={{ fontSize: 11.5, color: '#64748B' }}>
                              Verified across {realRating.reviewCount} customer dining observations.
                            </div>
                          </div>
                        ) : (
                          /* STATE 3: NOT YET VERIFIED ON FOODSAFE365 */
                          <div style={{
                            background: '#F8FAFC',
                            border: '1px dashed #CBD5E1',
                            borderRadius: 10,
                            padding: '10px 12px',
                            marginBottom: 16,
                            fontSize: 11.5,
                            color: '#64748B'
                          }}>
                            <span>No verified kitchen logs uploaded yet. Share your dining observation to verify this kitchen.</span>
                          </div>
                        )}
                      </div>

                      {/* SINGLE PRIMARY ACTION BUTTON + CONDITIONAL RECORD LINK */}
                      <div>
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            handleInitiateRating(r);
                          }}
                          style={{
                            width: '100%',
                            minHeight: 44,
                            background: '#059669',
                            color: '#FFFFFF',
                            border: 'none',
                            borderRadius: 10,
                            fontSize: 13.5,
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 6,
                            boxShadow: '0 2px 6px rgba(5, 150, 105, 0.22)'
                          }}
                        >
                          <Star size={14} fill="#FFFFFF" />
                          <span>{hasRecords ? 'Rate Safety' : 'Be First to Rate Safety'}</span>
                        </button>

                        {/* Show "See Daily Record" ONLY if record actually exists! */}
                        {hasRecords ? (
                          <div style={{ textAlign: 'center', marginTop: 8 }}>
                            <button
                              type="button"
                              onClick={e => {
                                e.stopPropagation();
                                setPassportModalRestaurant(r);
                              }}
                              style={{
                                background: 'none',
                                border: 'none',
                                color: '#047857',
                                fontSize: 12,
                                fontWeight: 700,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                textDecoration: 'underline'
                              }}
                            >
                              <ShieldCheck size={13} />
                              <span>See Verified Daily Record →</span>
                            </button>
                          </div>
                        ) : (
                          <div style={{ textAlign: 'center', marginTop: 8 }}>
                            <Link
                              href={`/claim/${encodeURIComponent(r.id)}`}
                              onClick={e => e.stopPropagation()}
                              style={{
                                color: '#64748B',
                                fontSize: 11.5,
                                fontWeight: 600,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                textDecoration: 'none'
                              }}
                            >
                              <span>Manage this outlet? Claim Profile →</span>
                            </Link>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* PAGINATION / SEE MORE BUTTON (Shows 6 initially) */}
              {filteredRestaurants.length > 6 && (
                <div style={{ textAlign: 'center', marginTop: 24 }}>
                  <button
                    type="button"
                    onClick={() => setShowAllCards(!showAllCards)}
                    style={{
                      background: '#FFFFFF',
                      border: '1.5px solid #CBD5E1',
                      color: '#0F2922',
                      padding: '10px 24px',
                      borderRadius: 9999,
                      fontSize: 13.5,
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      boxShadow: '0 2px 6px rgba(0,0,0,0.04)'
                    }}
                  >
                    <span>
                      {showAllCards
                        ? t('landing.seeLess')
                        : `${t('landing.seeMore')} (${filteredRestaurants.length - 6} more) ↓`}
                    </span>
                  </button>
                </div>
              )}

              {filteredRestaurants.length === 0 && (
                <div style={{
                  textAlign: 'center',
                  padding: '40px 20px',
                  background: '#FFFFFF',
                  borderRadius: 16,
                  border: '1px dashed #CBD5E1',
                  marginTop: 16
                }}>
                  <p style={{ fontSize: 16, color: '#475569', margin: '0 0 16px' }}>
                    No restaurants or clubs found matching &ldquo;{searchQuery}&rdquo;.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setNewRestName(searchQuery.trim());
                      setShowAddModal(true);
                    }}
                    style={{
                      background: '#059669',
                      color: '#FFFFFF',
                      padding: '10px 20px',
                      borderRadius: 10,
                      fontSize: 14,
                      fontWeight: 700,
                      border: 'none',
                      cursor: 'pointer'
                    }}
                  >
                    ➕ Add &ldquo;{searchQuery}&rdquo; to FoodSafe365
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      )}

      {/* BRANCH B: FOOD BUSINESS (3-Card Role Picker, Ops behind login) */}
      {activeMode === 'food_business' && (
        <section id="business-picker" style={{
          maxWidth: 960,
          margin: '0 auto',
          width: '100%',
          padding: '24px 16px 48px'
        }}>
          <div style={{ textAlign: 'center', marginBottom: 28 }}>
            <span style={{
              fontSize: 11.5,
              fontWeight: 800,
              color: '#059669',
              textTransform: 'uppercase',
              letterSpacing: '0.06em'
            }}>
              FOR RESTAURANTS &amp; KITCHENS
            </span>
            <h2 style={{ fontSize: 24, fontWeight: 900, color: '#0F2922', margin: '6px 0 8px' }}>
              Start your free kitchen check
            </h2>
            <p style={{ fontSize: 14, color: '#64748B', margin: 0 }}>
              Pick your business type. Check your kitchen, fix what is wrong, and keep a daily record.
            </p>
          </div>

          {/* 3-CARD ROLE PICKER: Restaurant, Grocery, Service Provider */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))',
            gap: 20,
            marginBottom: 32
          }}>
            {/* Card 1: Restaurant */}
            <div style={{
              background: '#FFFFFF',
              border: '1.5px solid #E2E8F0',
              borderRadius: 20,
              padding: '24px 22px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              boxShadow: '0 4px 14px rgba(0, 0, 0, 0.04)'
            }}>
              <div>
                <div style={{
                  width: 48,
                  height: 48,
                  borderRadius: 14,
                  background: 'rgba(16, 185, 129, 0.12)',
                  color: '#059669',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 16
                }}>
                  <UtensilsCrossed size={24} />
                </div>
                <h3 style={{ margin: '0 0 8px', fontSize: 19, fontWeight: 800, color: '#0F2922' }}>
                  {t('landing.role.restaurant')}
                </h3>
                <p style={{ margin: '0 0 20px', fontSize: 13.5, color: '#475569', lineHeight: 1.5 }}>
                  {t('landing.role.restaurant.desc')}
                </p>
              </div>

              {/* Single "Get started" button */}
              <Link
                href="/onboarding"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  minHeight: 48,
                  background: '#059669',
                  color: '#FFFFFF',
                  borderRadius: 12,
                  fontSize: 14.5,
                  fontWeight: 800,
                  textDecoration: 'none',
                  boxShadow: '0 2px 8px rgba(5, 150, 105, 0.25)'
                }}
              >
                <span>{t('landing.getStarted')}</span>
                <ArrowRight size={16} />
              </Link>
            </div>

            {/* Card 2: Grocery Store */}
            <div style={{
              background: '#FFFFFF',
              border: '1.5px solid #E2E8F0',
              borderRadius: 20,
              padding: '24px 22px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              boxShadow: '0 4px 14px rgba(0, 0, 0, 0.04)'
            }}>
              <div>
                <div style={{
                  width: 48,
                  height: 48,
                  borderRadius: 14,
                  background: 'rgba(2, 132, 199, 0.12)',
                  color: '#0284c7',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 16
                }}>
                  <ShoppingBag size={24} />
                </div>
                <h3 style={{ margin: '0 0 8px', fontSize: 19, fontWeight: 800, color: '#0F2922' }}>
                  {t('landing.role.grocery')}
                </h3>
                <p style={{ margin: '0 0 20px', fontSize: 13.5, color: '#475569', lineHeight: 1.5 }}>
                  {t('landing.role.grocery.desc')}
                </p>
              </div>

              {/* Single "Get started" button */}
              <Link
                href="/onboarding/grocery"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  minHeight: 48,
                  background: '#0284c7',
                  color: '#FFFFFF',
                  borderRadius: 12,
                  fontSize: 14.5,
                  fontWeight: 800,
                  textDecoration: 'none',
                  boxShadow: '0 2px 8px rgba(2, 132, 199, 0.25)'
                }}
              >
                <span>{t('landing.getStarted')}</span>
                <ArrowRight size={16} />
              </Link>
            </div>

            {/* Card 3: Service Provider */}
            <div style={{
              background: '#FFFFFF',
              border: '1.5px solid #E2E8F0',
              borderRadius: 20,
              padding: '24px 22px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              boxShadow: '0 4px 14px rgba(0, 0, 0, 0.04)'
            }}>
              <div>
                <div style={{
                  width: 48,
                  height: 48,
                  borderRadius: 14,
                  background: 'rgba(124, 58, 237, 0.12)',
                  color: '#7c3aed',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 16
                }}>
                  <Wrench size={24} />
                </div>
                <h3 style={{ margin: '0 0 8px', fontSize: 19, fontWeight: 800, color: '#0F2922' }}>
                  {t('landing.role.provider')}
                </h3>
                <p style={{ margin: '0 0 20px', fontSize: 13.5, color: '#475569', lineHeight: 1.5 }}>
                  {t('landing.role.provider.desc')}
                </p>
              </div>

              {/* Single "Get started" button */}
              <Link
                href="/onboarding/provider"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  minHeight: 48,
                  background: '#7c3aed',
                  color: '#FFFFFF',
                  borderRadius: 12,
                  fontSize: 14.5,
                  fontWeight: 800,
                  textDecoration: 'none',
                  boxShadow: '0 2px 8px rgba(124, 58, 237, 0.25)'
                }}
              >
                <span>{t('landing.getStarted')}</span>
                <ArrowRight size={16} />
              </Link>
            </div>
          </div>

          {/* All ops and dashboard links kept securely behind login */}
          <div style={{
            background: '#F1F5F0',
            border: '1px solid #E2E8F0',
            borderRadius: 14,
            padding: '16px 20px',
            textAlign: 'center',
            fontSize: 13.5,
            color: '#475569'
          }}>
            Already registered?{' '}
            <Link href="/login" style={{ color: '#059669', fontWeight: 800, textDecoration: 'underline' }}>
              Log in to your Kitchen Operations Dashboard
            </Link>
          </div>
        </section>
      )}

      {/* Global Clean Footer */}
      <footer style={{
        borderTop: '1px solid #E2E8F0',
        background: '#FFFFFF',
        padding: '24px 16px calc(env(safe-area-inset-bottom, 0px) + 84px)',
        marginTop: 'auto'
      }}>
        <div style={{
          maxWidth: 960,
          margin: '0 auto',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 16
        }}>
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: 13 }}>
            <Link href="/about" style={{ color: '#475569', textDecoration: 'none', fontWeight: 600 }}>About</Link>
            <Link href="/providers" style={{ color: '#059669', textDecoration: 'none', fontWeight: 700 }}>Service Providers</Link>
            <Link href="/food-safety-why" style={{ color: '#475569', textDecoration: 'none', fontWeight: 600 }}>Learning Hub</Link>
            <Link href="/haccp" style={{ color: '#475569', textDecoration: 'none', fontWeight: 600 }}>HACCP</Link>
            <Link href="/contact" style={{ color: '#475569', textDecoration: 'none', fontWeight: 600 }}>Contact</Link>
            <Link href="/privacy" style={{ color: '#475569', textDecoration: 'none', fontWeight: 600 }}>Privacy</Link>
          </div>
          <div style={{ fontSize: 12.5, color: '#64748B' }}>
            © {new Date().getFullYear()} FoodSafe365
          </div>
        </div>
      </footer>

      {/* ========================================================================= */}
      {/* CHAIN OUTLET SELECTION MODAL: Multi-outlet chains ask which branch */}
      {/* ========================================================================= */}
      {chainModalRestaurant && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.75)',
          backdropFilter: 'blur(6px)',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 16
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: 20,
            maxWidth: 440,
            width: '100%',
            padding: 24,
            boxShadow: '0 25px 60px rgba(0,0,0,0.3)',
            position: 'relative'
          }}>
            <button
              type="button"
              onClick={() => setChainModalRestaurant(null)}
              style={{
                position: 'absolute',
                top: 16,
                right: 16,
                background: '#f1f5f9',
                border: 'none',
                borderRadius: '50%',
                width: 32,
                height: 32,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#64748b'
              }}
            >
              <X size={18} />
            </button>
            <div style={{ textAlign: 'center', marginBottom: 18 }}>
              <div style={{
                width: 48,
                height: 48,
                borderRadius: 14,
                background: 'rgba(16, 185, 129, 0.12)',
                color: '#059669',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 10px'
              }}>
                <Building2 size={24} />
              </div>
              <h3 style={{ margin: '0 0 4px', fontSize: 19, fontWeight: 900, color: '#0F2922' }}>
                Which outlet are you rating?
              </h3>
              <p style={{ margin: 0, fontSize: 13, color: '#64748B' }}>
                Select your branch of <strong>{chainModalRestaurant.name}</strong> for accurate kitchen records:
              </p>
            </div>

            {/* Quick Branch Options */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
              {[
                'Colaba Causeway',
                'Bandra West (Linking Road)',
                'Lower Parel (High Street Phoenix)',
                'Andheri West (Lokhandwala)',
                'Dadar West'
              ].map(branch => (
                <button
                  key={branch}
                  type="button"
                  onClick={() => handleSelectChainBranch(branch)}
                  style={{
                    padding: '10px 14px',
                    borderRadius: 10,
                    border: '1.5px solid #E2E8F0',
                    background: '#F8FAF6',
                    fontSize: 13.5,
                    fontWeight: 700,
                    color: '#0F2922',
                    textAlign: 'left',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                  }}
                >
                  <span>📍 {branch}</span>
                  <span style={{ color: '#059669' }}>Select →</span>
                </button>
              ))}
            </div>

            {/* Custom Branch input */}
            <form onSubmit={e => {
              e.preventDefault();
              if (customBranchInput.trim()) {
                handleSelectChainBranch(customBranchInput.trim());
              }
            }}>
              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  type="text"
                  placeholder="Or enter other branch..."
                  value={customBranchInput}
                  onChange={e => setCustomBranchInput(e.target.value)}
                  style={{
                    flex: 1,
                    padding: '9px 12px',
                    borderRadius: 8,
                    border: '1.5px solid #CBD5E1',
                    fontSize: 13
                  }}
                />
                <button
                  type="submit"
                  disabled={!customBranchInput.trim()}
                  style={{
                    padding: '9px 14px',
                    borderRadius: 8,
                    background: '#059669',
                    color: '#ffffff',
                    border: 'none',
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: customBranchInput.trim() ? 'pointer' : 'default',
                    opacity: customBranchInput.trim() ? 1 : 0.6
                  }}
                >
                  Continue
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 1: INTERACTIVE 5-STAR RATING MODAL (Working Resend Alerts Pipeline) */}
      {/* ========================================================================= */}
      {ratingModalRestaurant && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.75)',
          backdropFilter: 'blur(6px)',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 16
        }}>
          <div style={{
            background: '#17231F',
            border: '1.5px solid rgba(16, 185, 129, 0.35)',
            borderRadius: 22,
            maxWidth: 540,
            width: '100%',
            maxHeight: '92vh',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '0 25px 60px -15px rgba(0,0,0,0.6)',
            overflow: 'hidden',
            position: 'relative'
          }}>
            {/* Modal Header */}
            <div style={{
              background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
              padding: '18px 22px',
              color: '#ffffff',
              position: 'relative'
            }}>
              <button
                type="button"
                onClick={() => {
                  setRatingModalRestaurant(null);
                  setRatingConfirmation(null);
                }}
                style={{
                  position: 'absolute',
                  top: 14,
                  right: 14,
                  background: 'rgba(255,255,255,0.2)',
                  border: 'none',
                  borderRadius: '50%',
                  width: 30,
                  height: 30,
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer'
                }}
              >
                <X size={16} />
              </button>
              <span style={{
                background: 'rgba(255,255,255,0.25)',
                padding: '2px 8px',
                borderRadius: 9999,
                fontSize: 10.5,
                fontWeight: 800,
                textTransform: 'uppercase',
                display: 'inline-block',
                marginBottom: 4
              }}>
                DINER EXPERIENCE &amp; POST-MEAL COMFORT RATING
              </span>
              <h3 style={{ margin: 0, fontSize: 19, fontWeight: 900 }}>
                {ratingModalRestaurant.name}
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: 12.5, opacity: 0.9 }}>
                {ratingModalRestaurant.location} · {ratingModalRestaurant.tableCode}
              </p>
            </div>

            {/* Modal Body: Either Confirmation or Rating Form */}
            {ratingConfirmation ? (
              <div style={{ padding: 24, textAlign: 'center', overflowY: 'auto' }}>
                <div style={{
                  width: 54,
                  height: 54,
                  borderRadius: '50%',
                  background: 'rgba(16, 185, 129, 0.2)',
                  color: '#10b981',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 16px'
                }}>
                  <CheckCircle2 size={32} />
                </div>
                <h3 style={{ fontSize: 21, fontWeight: 900, color: '#ffffff', margin: '0 0 6px' }}>
                  Thank You for Your Rating!
                </h3>
                <p style={{ fontSize: 13.5, color: '#cbd5e1', maxWidth: 420, margin: '0 auto 20px', lineHeight: 1.5 }}>
                  Your rating for <strong>{ratingConfirmation.restaurantName}</strong> has been shared directly with restaurant management.
                </p>
                <div style={{
                  background: '#131b26',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  borderRadius: 14,
                  padding: '14px 18px',
                  textAlign: 'left',
                  maxWidth: 380,
                  margin: '0 auto 20px',
                  fontSize: 13,
                  color: '#cbd5e1'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <span style={{ color: '#94A3B8' }}>Overall Score:</span>
                    <strong style={{ color: '#10b981' }}>{ratingConfirmation.score} / 5★</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <span style={{ color: '#94A3B8' }}>Date of Visit:</span>
                    <span style={{ color: '#ffffff', fontWeight: 600 }}>{ratingConfirmation.visitDate || rateVisitDate}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#94A3B8' }}>Table / Seat:</span>
                    <span style={{ color: '#ffffff', fontWeight: 600 }}>{ratingConfirmation.table}</span>
                  </div>
                </div>

                {ratingConfirmation.isUnclaimed && (
                  <div style={{
                    background: 'rgba(5, 150, 105, 0.12)',
                    border: '1px solid rgba(5, 150, 105, 0.35)',
                    borderRadius: 12,
                    padding: '14px 16px',
                    maxWidth: 380,
                    margin: '0 auto 18px',
                    fontSize: 12.5,
                    color: '#a7f3d0',
                    textAlign: 'center'
                  }}>
                    <p style={{ margin: '0 0 8px', fontWeight: 600, color: '#ecfdf5' }}>
                      Are you the owner or manager of {ratingConfirmation.restaurantName}?
                    </p>
                    <Link
                      href={`/claim/${encodeURIComponent(ratingConfirmation.restaurantId)}`}
                      style={{
                        display: 'inline-block',
                        background: '#059669',
                        color: '#ffffff',
                        fontSize: 12.5,
                        fontWeight: 700,
                        padding: '7px 16px',
                        borderRadius: 8,
                        textDecoration: 'none'
                      }}
                    >
                      Claim Profile &amp; Control Plan →
                    </Link>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setRatingModalRestaurant(null);
                    setRatingConfirmation(null);
                  }}
                  style={{
                    background: '#059669',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: 10,
                    padding: '10px 24px',
                    fontSize: 14,
                    fontWeight: 800,
                    cursor: 'pointer'
                  }}
                >
                  Done
                </button>
              </div>
            ) : (
              <div style={{ padding: '20px 22px', display: 'flex', flexDirection: 'column', flex: 1, overflowY: 'auto' }}>
                {/* Progress Bar (Step X of 7) */}
                <div style={{ marginBottom: 18 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <span style={{ fontSize: 11.5, fontWeight: 800, color: '#10b981', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      {ratingStep <= 5 ? `Question ${ratingStep} of 5` : ratingStep === 6 ? 'Step 6: Notes & Photo' : 'Final Step: Verification'}
                    </span>
                    <span style={{ fontSize: 11.5, color: '#94A3B8' }}>
                      {Math.round((ratingStep / 7) * 100)}% Complete
                    </span>
                  </div>
                  <div style={{ width: '100%', height: 6, background: 'rgba(255,255,255,0.1)', borderRadius: 9999, overflow: 'hidden' }}>
                    <div style={{
                      width: `${(ratingStep / 7) * 100}%`,
                      height: '100%',
                      background: 'linear-gradient(90deg, #10b981, #059669)',
                      borderRadius: 9999,
                      transition: 'width 0.3s ease'
                    }} />
                  </div>
                </div>

                {/* Next-Day / Past Visit Notice + How Diner Rating Works Without Seeing the Kitchen */}
                <div style={{
                  background: 'rgba(16, 185, 129, 0.1)',
                  border: '1px solid rgba(16, 185, 129, 0.28)',
                  borderRadius: 10,
                  padding: '8px 12px',
                  fontSize: 11.5,
                  color: '#a7f3d0',
                  marginBottom: 10,
                  lineHeight: 1.4
                }}>
                  💡 <strong>No Kitchen Access Needed — Rate Today or the Next Day:</strong> Since diners cannot see inside a closed kitchen, you only rate <strong>what you experience at your table</strong> (served food temp, oil freshness, table &amp; server hygiene) and <strong>how your stomach felt afterwards (same day or next day loose motion/vomiting)</strong>. Inside-the-kitchen controls (12 Critical Daily Checks) are logged separately by the restaurant &amp; flagged automatically if you report an issue.
                </div>

                <div style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 8,
                  marginBottom: 14
                }}>
                  {/* Date of Visit Selector */}
                  <div style={{
                    background: '#131b26',
                    padding: '6px 10px',
                    borderRadius: 10,
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: 11, color: '#94A3B8', fontWeight: 600 }}>Date of Visit:</span>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button
                          type="button"
                          onClick={() => setRateVisitDate(new Date().toISOString().split('T')[0])}
                          style={{
                            background: rateVisitDate === new Date().toISOString().split('T')[0] ? '#059669' : 'rgba(255,255,255,0.08)',
                            color: '#ffffff',
                            border: 'none',
                            borderRadius: 4,
                            padding: '1px 5px',
                            fontSize: 10,
                            fontWeight: 700,
                            cursor: 'pointer'
                          }}
                        >
                          Today
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const y = new Date();
                            y.setDate(y.getDate() - 1);
                            setRateVisitDate(y.toISOString().split('T')[0]);
                          }}
                          style={{
                            background: (() => {
                              const y = new Date();
                              y.setDate(y.getDate() - 1);
                              return rateVisitDate === y.toISOString().split('T')[0] ? '#059669' : 'rgba(255,255,255,0.08)';
                            })(),
                            color: '#ffffff',
                            border: 'none',
                            borderRadius: 4,
                            padding: '1px 5px',
                            fontSize: 10,
                            fontWeight: 700,
                            cursor: 'pointer'
                          }}
                        >
                          Yesterday
                        </button>
                      </div>
                    </div>
                    <input
                      type="date"
                      max={new Date().toISOString().split('T')[0]}
                      value={rateVisitDate}
                      onChange={e => setRateVisitDate(e.target.value)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: '#ffffff',
                        fontSize: 12,
                        fontWeight: 700,
                        outline: 'none',
                        width: '100%',
                        colorScheme: 'dark'
                      }}
                    />
                  </div>

                  {/* Table / Counter Attribution */}
                  <div style={{
                    background: '#131b26',
                    padding: '6px 10px',
                    borderRadius: 10,
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 4
                  }}>
                    <span style={{ fontSize: 11, color: '#94A3B8', fontWeight: 600 }}>Table / Counter / Hall:</span>
                    <input
                      type="text"
                      value={rateTableNum}
                      onChange={e => setRateTableNum(e.target.value)}
                      placeholder="E.g. Table 4 / Club Lounge"
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: '#ffffff',
                        fontSize: 12,
                        fontWeight: 700,
                        outline: 'none',
                        width: '100%'
                      }}
                    />
                  </div>
                </div>

                {/* STEP 1: CUTLERY & TABLE */}
                {ratingStep === 1 && (
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', textAlign: 'center', padding: '10px 0 20px' }}>
                    <div style={{ fontSize: 32, marginBottom: 8 }}>🍽️</div>
                    <span style={{ fontSize: 12, fontWeight: 700, color: '#10b981', textTransform: 'uppercase', marginBottom: 4 }}>
                      Pillar 1 · Visible Dining Hygiene
                    </span>
                    <h4 style={{ fontSize: 18, fontWeight: 800, color: '#ffffff', margin: '0 0 8px' }}>
                      Table, Plate &amp; Cutlery Hygiene
                    </h4>
                    <p style={{ fontSize: 13, color: '#94A3B8', margin: '0 0 24px', lineHeight: 1.4 }}>
                      Were dining tables, plates, glasses, and cutlery clean, dry, and free from oily residue or flies?
                    </p>
                    
                    <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginBottom: 12 }}>
                      {[1, 2, 3, 4, 5].map(star => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRateScores(prev => ({ ...prev, q1: star }))}
                          style={{
                            background: star <= rateScores.q1 ? 'rgba(16, 185, 129, 0.2)' : 'rgba(255,255,255,0.05)',
                            border: star <= rateScores.q1 ? '2px solid #10b981' : '1px solid rgba(255,255,255,0.1)',
                            borderRadius: 14,
                            width: 52,
                            height: 52,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            transition: 'all 0.15s ease'
                          }}
                        >
                          <Star
                            size={28}
                            fill={star <= rateScores.q1 ? '#10b981' : 'transparent'}
                            color={star <= rateScores.q1 ? '#10b981' : '#64748b'}
                          />
                        </button>
                      ))}
                    </div>
                    <span style={{ fontSize: 13, fontWeight: 700, color: rateScores.q1 > 0 ? '#10b981' : '#64748b', minHeight: 20 }}>
                      {rateScores.q1 === 1 ? '1★ Unclean / Oily residue or flies' :
                       rateScores.q1 === 2 ? '2★ Sticky table or stained cutlery' :
                       rateScores.q1 === 3 ? '3★ Acceptable cleanliness' :
                       rateScores.q1 === 4 ? '4★ Clean & well wiped' :
                       rateScores.q1 === 5 ? '5★ Spotless & sparkling' : 'Tap a star to rate'}
                    </span>
                  </div>
                )}

                {/* STEP 2: SERVER HYGIENE & HANDLING */}
                {ratingStep === 2 && (
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', textAlign: 'center', padding: '10px 0 20px' }}>
                    <div style={{ fontSize: 32, marginBottom: 8 }}>🧑‍🍳</div>
                    <span style={{ fontSize: 12, fontWeight: 700, color: '#10b981', textTransform: 'uppercase', marginBottom: 4 }}>
                      Pillar 2 · Server Hygiene &amp; Handling
                    </span>
                    <h4 style={{ fontSize: 18, fontWeight: 800, color: '#ffffff', margin: '0 0 8px' }}>
                      Server Grooming &amp; Safe Food Service
                    </h4>
                    <p style={{ fontSize: 13, color: '#94A3B8', margin: '0 0 24px', lineHeight: 1.4 }}>
                      Were servers wearing clean attire and serving food hygienically (not touching food or glass rims with bare fingers)?
                    </p>
                    
                    <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginBottom: 12 }}>
                      {[1, 2, 3, 4, 5].map(star => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRateScores(prev => ({ ...prev, q2: star }))}
                          style={{
                            background: star <= rateScores.q2 ? 'rgba(16, 185, 129, 0.2)' : 'rgba(255,255,255,0.05)',
                            border: star <= rateScores.q2 ? '2px solid #10b981' : '1px solid rgba(255,255,255,0.1)',
                            borderRadius: 14,
                            width: 52,
                            height: 52,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          <Star
                            size={28}
                            fill={star <= rateScores.q2 ? '#10b981' : 'transparent'}
                            color={star <= rateScores.q2 ? '#10b981' : '#64748b'}
                          />
                        </button>
                      ))}
                    </div>
                    <span style={{ fontSize: 13, fontWeight: 700, color: rateScores.q2 > 0 ? '#10b981' : '#64748b', minHeight: 20 }}>
                      {rateScores.q2 === 1 ? '1★ Unhygienic handling / untidy attire' :
                       rateScores.q2 === 2 ? '2★ Visible stains / careless service' :
                       rateScores.q2 === 3 ? '3★ Basic hygiene observed' :
                       rateScores.q2 === 4 ? '4★ Clean attire & hygienic service' :
                       rateScores.q2 === 5 ? '5★ Immaculate grooming & safe handling' : 'Tap a star to rate'}
                    </span>
                  </div>
                )}

                {/* STEP 3: SERVED TEMPERATURE, FRESHNESS & OIL QUALITY (STORAGE & TEMP PROXY) */}
                {ratingStep === 3 && (
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', textAlign: 'center', padding: '10px 0 20px' }}>
                    <div style={{ fontSize: 32, marginBottom: 8 }}>🌡️🍲</div>
                    <span style={{ fontSize: 12, fontWeight: 700, color: '#10b981', textTransform: 'uppercase', marginBottom: 4 }}>
                      Pillar 3 · Kitchen Storage &amp; Temp Proxy
                    </span>
                    <h4 style={{ fontSize: 18, fontWeight: 800, color: '#ffffff', margin: '0 0 8px' }}>
                      Served Temperature, Freshness &amp; Oil Quality
                    </h4>
                    <p style={{ fontSize: 13, color: '#94A3B8', margin: '0 0 18px', lineHeight: 1.45 }}>
                      Since diners can&apos;t see inside the kitchen: was hot food served piping hot, cold items properly chilled, and was the meal free from stale/sour odor or heavy, reused frying oil?
                    </p>
                    
                    <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginBottom: 12 }}>
                      {[1, 2, 3, 4, 5].map(star => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRateScores(prev => ({ ...prev, q3: star }))}
                          style={{
                            background: star <= rateScores.q3 ? 'rgba(16, 185, 129, 0.2)' : 'rgba(255,255,255,0.05)',
                            border: star <= rateScores.q3 ? '2px solid #10b981' : '1px solid rgba(255,255,255,0.1)',
                            borderRadius: 14,
                            width: 52,
                            height: 52,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          <Star
                            size={28}
                            fill={star <= rateScores.q3 ? '#10b981' : 'transparent'}
                            color={star <= rateScores.q3 ? '#10b981' : '#64748b'}
                          />
                        </button>
                      ))}
                    </div>
                    <span style={{ fontSize: 13, fontWeight: 700, color: rateScores.q3 > 0 ? '#10b981' : '#64748b', minHeight: 20 }}>
                      {rateScores.q3 === 1 ? '1★ Stale/sour odor, rancid oil, or unsafe temp' :
                       rateScores.q3 === 2 ? '2★ Lukewarm food or heavy reused oil' :
                       rateScores.q3 === 3 ? '3★ Acceptable temperature & freshness' :
                       rateScores.q3 === 4 ? '4★ Freshly cooked & served at right temp' :
                       rateScores.q3 === 5 ? '5★ Piping hot / crisp chilled & clean oil' : 'Tap a star to rate'}
                    </span>
                  </div>
                )}

                {/* STEP 4: WATER & WASHROOM */}
                {ratingStep === 4 && (
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', textAlign: 'center', padding: '10px 0 20px' }}>
                    <div style={{ fontSize: 32, marginBottom: 8 }}>🚰</div>
                    <span style={{ fontSize: 12, fontWeight: 700, color: '#10b981', textTransform: 'uppercase', marginBottom: 4 }}>
                      Pillar 4 · Water, Ice &amp; Washbasin
                    </span>
                    <h4 style={{ fontSize: 18, fontWeight: 800, color: '#ffffff', margin: '0 0 8px' }}>
                      Safe Drinking Water &amp; Handwash Facility
                    </h4>
                    <p style={{ fontSize: 13, color: '#94A3B8', margin: '0 0 24px', lineHeight: 1.4 }}>
                      Was drinking water/ice clean and odor-free, and was the customer washbasin stocked with soap and running water?
                    </p>
                    
                    <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginBottom: 12 }}>
                      {[1, 2, 3, 4, 5].map(star => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRateScores(prev => ({ ...prev, q4: star }))}
                          style={{
                            background: star <= rateScores.q4 ? 'rgba(16, 185, 129, 0.2)' : 'rgba(255,255,255,0.05)',
                            border: star <= rateScores.q4 ? '2px solid #10b981' : '1px solid rgba(255,255,255,0.1)',
                            borderRadius: 14,
                            width: 52,
                            height: 52,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          <Star
                            size={28}
                            fill={star <= rateScores.q4 ? '#10b981' : 'transparent'}
                            color={star <= rateScores.q4 ? '#10b981' : '#64748b'}
                          />
                        </button>
                      ))}
                    </div>
                    <span style={{ fontSize: 13, fontWeight: 700, color: rateScores.q4 > 0 ? '#10b981' : '#64748b', minHeight: 20 }}>
                      {rateScores.q4 === 1 ? '1★ No soap / dirty basin or questionable water' :
                       rateScores.q4 === 2 ? '2★ Poor washroom hygiene' :
                       rateScores.q4 === 3 ? '3★ Functional wash area' :
                       rateScores.q4 === 4 ? '4★ Clean basin with soap & safe water' :
                       rateScores.q4 === 5 ? '5★ Sparkling basin, soap & purified water' : 'Tap a star to rate'}
                    </span>
                  </div>
                )}

                {/* STEP 5: POST-MEAL STOMACH COMFORT & DIGESTIVE SAFETY (NEXT-DAY CHECK) */}
                {ratingStep === 5 && (
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', textAlign: 'center', padding: '8px 0 16px' }}>
                    <div style={{ fontSize: 32, marginBottom: 6 }}>🩺🛡️</div>
                    <span style={{ fontSize: 11.5, fontWeight: 800, color: '#10b981', textTransform: 'uppercase', marginBottom: 4 }}>
                      Pillar 5 · Post-Meal Digestive Safety (Same / Next Day)
                    </span>
                    <h4 style={{ fontSize: 17.5, fontWeight: 800, color: '#ffffff', margin: '0 0 8px' }}>
                      Post-Meal Stomach Comfort (Loose Motion / Vomiting Check)
                    </h4>
                    <p style={{ fontSize: 12.5, color: '#cbd5e1', margin: '0 0 12px', lineHeight: 1.45 }}>
                      Poor kitchen hygiene, bad cold storage, or temperature abuse inside the kitchen often shows up <strong>hours later or the next day</strong>. Did the meal sit well with your stomach, or did anyone experience stomach upset, loose motion, or vomiting?
                    </p>
                    <div style={{
                      background: 'rgba(16, 185, 129, 0.1)',
                      border: '1px solid rgba(16, 185, 129, 0.25)',
                      borderRadius: 10,
                      padding: '7px 11px',
                      fontSize: 11.5,
                      color: '#a7f3d0',
                      marginBottom: 16,
                      lineHeight: 1.35
                    }}>
                      💡 <strong>Still at the table?</strong> Rate <strong>4★–5★</strong> if your meal feels fresh and comfortable right now—you can always return later or the next day to report any stomach discomfort.
                    </div>
                    
                    <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginBottom: 12 }}>
                      {[1, 2, 3, 4, 5].map(star => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRateScores(prev => ({ ...prev, q5: star }))}
                          style={{
                            background: star <= rateScores.q5
                              ? (rateScores.q5 <= 2 ? 'rgba(239, 68, 68, 0.25)' : 'rgba(16, 185, 129, 0.2)')
                              : 'rgba(255,255,255,0.05)',
                            border: star <= rateScores.q5
                              ? (rateScores.q5 <= 2 ? '2px solid #ef4444' : '2px solid #10b981')
                              : '1px solid rgba(255,255,255,0.1)',
                            borderRadius: 14,
                            width: 52,
                            height: 52,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          <Star
                            size={28}
                            fill={star <= rateScores.q5 ? (rateScores.q5 <= 2 ? '#ef4444' : '#10b981') : 'transparent'}
                            color={star <= rateScores.q5 ? (rateScores.q5 <= 2 ? '#ef4444' : '#10b981') : '#64748b'}
                          />
                        </button>
                      ))}
                    </div>
                    <span style={{
                      fontSize: 13,
                      fontWeight: 700,
                      color: rateScores.q5 > 0 ? (rateScores.q5 <= 2 ? '#f87171' : '#10b981') : '#64748b',
                      minHeight: 20
                    }}>
                      {rateScores.q5 === 1 ? '1★ Severe: Loose motion or vomiting (same/next day)' :
                       rateScores.q5 === 2 ? '2★ Stomach upset, cramps, acidity, or nausea after eating' :
                       rateScores.q5 === 3 ? '3★ Mild heaviness, bloating, or oily after-effect' :
                       rateScores.q5 === 4 ? '4★ Good — meal sat well, zero stomach discomfort' :
                       rateScores.q5 === 5 ? '5★ 100% Comfortable — felt great next day, safe for family' : 'Tap a star to rate'}
                    </span>
                  </div>
                )}

                {/* STEP 6: OBSERVATIONS & OPTIONAL PHOTO */}
                {ratingStep === 6 && (
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 14, padding: '6px 0 16px' }}>
                    <div>
                      <h4 style={{ fontSize: 16, fontWeight: 800, color: '#ffffff', margin: '0 0 4px' }}>
                        Observations, Post-Meal Symptoms &amp; Optional Photo
                      </h4>
                      <p style={{ fontSize: 12.5, color: '#94A3B8', margin: 0 }}>
                        Mention specific dishes, temperature/storage observations, or any post-meal stomach discomfort so kitchen management can investigate immediately.
                      </p>
                    </div>

                    {/* Quick Observation / Symptom Chips */}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {[
                        '✅ Meal felt fresh & sat well',
                        '⚠️ Next-day loose motion after eating',
                        '⚠️ Vomiting / nausea after meal',
                        '⚠️ Stomach cramps / heavy reused oil',
                        '🌡️ Food served lukewarm / poor storage smell'
                      ].map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => {
                            if (!rateRemarks.includes(chip)) {
                              setRateRemarks(prev => prev ? `${prev.trim()} · ${chip}` : chip);
                            }
                          }}
                          style={{
                            background: chip.startsWith('⚠️') ? 'rgba(239, 68, 68, 0.14)' : 'rgba(255, 255, 255, 0.07)',
                            border: chip.startsWith('⚠️') ? '1px solid rgba(239, 68, 68, 0.35)' : '1px solid rgba(255, 255, 255, 0.15)',
                            color: chip.startsWith('⚠️') ? '#fca5a5' : '#cbd5e1',
                            fontSize: 11,
                            fontWeight: 600,
                            padding: '5px 10px',
                            borderRadius: 9999,
                            cursor: 'pointer'
                          }}
                        >
                          {chip}
                        </button>
                      ))}
                    </div>

                    <textarea
                      rows={3}
                      value={rateRemarks}
                      onChange={e => setRateRemarks(e.target.value)}
                      placeholder="E.g., Had paneer/chicken curry last night and experienced loose motion this morning, OR food was piping hot and felt completely comfortable..."
                      style={{
                        width: '100%',
                        background: '#131b26',
                        border: '1px solid rgba(255, 255, 255, 0.12)',
                        borderRadius: 10,
                        padding: '10px 12px',
                        color: '#ffffff',
                        fontSize: 13,
                        outline: 'none',
                        resize: 'none',
                        boxSizing: 'border-box'
                      }}
                    />

                    {/* Optional Photo Attachment */}
                    <div>
                      <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: '#e2e8f0', marginBottom: 6 }}>
                        Photo of Table / Cutlery / Food (Optional):
                      </label>
                      {ratingPhoto ? (
                        <div style={{ position: 'relative', display: 'inline-block' }}>
                          <img
                            src={ratingPhoto}
                            alt="Observation upload"
                            style={{ width: 90, height: 90, objectFit: 'cover', borderRadius: 10, border: '1px solid #10b981' }}
                          />
                          <button
                            type="button"
                            onClick={() => setRatingPhoto(null)}
                            style={{
                              position: 'absolute',
                              top: -6,
                              right: -6,
                              background: '#ef4444',
                              color: '#fff',
                              border: 'none',
                              borderRadius: '50%',
                              width: 22,
                              height: 22,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center'
                            }}
                          >
                            <X size={12} />
                          </button>
                        </div>
                      ) : (
                        <label style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 8,
                          background: '#131b26',
                          border: '1px dashed rgba(255,255,255,0.25)',
                          borderRadius: 10,
                          padding: '10px 16px',
                          color: '#cbd5e1',
                          fontSize: 13,
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}>
                          <Camera size={18} color="#10b981" />
                          <span>Attach Photo</span>
                          <input
                            type="file"
                            accept="image/*"
                            style={{ display: 'none' }}
                            onChange={e => {
                              const file = e.target.files?.[0];
                              if (file) {
                                const reader = new FileReader();
                                reader.onloadend = () => setRatingPhoto(reader.result as string);
                                reader.readAsDataURL(file);
                              }
                            }}
                          />
                        </label>
                      )}
                    </div>

                    {/* Manager Alert Checkbox */}
                    <div style={{
                      background: '#131b26',
                      border: '1px solid rgba(255, 255, 255, 0.08)',
                      borderRadius: 12,
                      padding: '12px 14px'
                    }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: 13, color: '#ffffff', fontWeight: 600 }}>
                        <input
                          type="checkbox"
                          checked={wantsFeedback}
                          onChange={e => setWantsFeedback(e.target.checked)}
                          style={{ width: 16, height: 16, accentColor: '#10b981' }}
                        />
                        <span>Request direct response from kitchen manager</span>
                      </label>
                      {wantsFeedback && (
                        <div style={{ marginTop: 10 }}>
                          <input
                            type="email"
                            placeholder="Your email address for manager reply"
                            value={dinerEmail}
                            onChange={e => setDinerEmail(e.target.value)}
                            style={{
                              width: '100%',
                              background: '#0F172A',
                              border: '1px solid rgba(16, 185, 129, 0.4)',
                              borderRadius: 8,
                              padding: '8px 12px',
                              color: '#ffffff',
                              fontSize: 13,
                              outline: 'none',
                              boxSizing: 'border-box'
                            }}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* STEP 7: PHONE & OTP VERIFICATION */}
                {ratingStep === 7 && (
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', textAlign: 'center', padding: '10px 0 20px' }}>
                    <div style={{
                      width: 50,
                      height: 50,
                      borderRadius: '50%',
                      background: 'rgba(16, 185, 129, 0.15)',
                      color: '#10b981',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      margin: '0 auto 12px'
                    }}>
                      <Smartphone size={26} />
                    </div>
                    <h4 style={{ fontSize: 18, fontWeight: 900, color: '#ffffff', margin: '0 0 6px' }}>
                      Verify to Submit
                    </h4>
                    <p style={{ fontSize: 12.5, color: '#94A3B8', margin: '0 auto 18px', maxWidth: 360, lineHeight: 1.4 }}>
                      FoodSafe365 verifies diner ratings to prevent spam and ensure 100% authentic community safety logs.
                    </p>

                    <div style={{ maxWidth: 320, margin: '0 auto', width: '100%' }}>
                      <div style={{ marginBottom: 14, textAlign: 'left' }}>
                        <label style={{ display: 'block', fontSize: 11.5, color: '#cbd5e1', fontWeight: 600, marginBottom: 4 }}>
                          Mobile Number
                        </label>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <input
                            type="tel"
                            maxLength={10}
                            placeholder="9876543210"
                            value={dinerPhoneInput}
                            onChange={e => {
                              setDinerPhoneInput(e.target.value);
                              setRatingOtpError('');
                            }}
                            style={{
                              flex: 1,
                              background: '#131b26',
                              border: '1px solid rgba(255,255,255,0.15)',
                              borderRadius: 10,
                              padding: '10px 14px',
                              color: '#ffffff',
                              fontSize: 14,
                              outline: 'none',
                              boxSizing: 'border-box'
                            }}
                          />
                          <button
                            type="button"
                            onClick={handleRatingSendOtp}
                            disabled={otpSending || otpCountdown > 0}
                            style={{
                              background: otpCountdown > 0 ? 'rgba(255,255,255,0.1)' : '#059669',
                              color: '#ffffff',
                              border: 'none',
                              borderRadius: 10,
                              padding: '10px 14px',
                              fontSize: 12,
                              fontWeight: 700,
                              cursor: (otpSending || otpCountdown > 0) ? 'not-allowed' : 'pointer',
                              whiteSpace: 'nowrap',
                              transition: 'all 0.15s ease'
                            }}
                          >
                            {otpSending ? 'Sending...' : otpCountdown > 0 ? `Resend (${otpCountdown}s)` : (otpSentState ? 'Resend' : 'Get OTP')}
                          </button>
                        </div>
                        {otpSentMessage && (
                          <p style={{ margin: '6px 0 0', fontSize: 11, color: '#10b981', fontWeight: 600 }}>
                            ✓ {otpSentMessage}
                          </p>
                        )}
                      </div>

                      <div style={{ marginBottom: 12, textAlign: 'left' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                          <label style={{ fontSize: 11.5, color: '#cbd5e1', fontWeight: 600 }}>
                            4-Digit OTP Code
                          </label>
                          <span style={{ fontSize: 11, color: '#94a3b8', fontWeight: 600 }}>
                            Test Code: 1234
                          </span>
                        </div>
                        <input
                          type="text"
                          maxLength={4}
                          placeholder="e.g. 5821"
                          value={dinerOtpInput}
                          onChange={e => {
                            setDinerOtpInput(e.target.value);
                            setRatingOtpError('');
                          }}
                          style={{
                            width: '100%',
                            background: '#131b26',
                            border: '1px solid rgba(16, 185, 129, 0.4)',
                            borderRadius: 10,
                            padding: '10px 14px',
                            color: '#ffffff',
                            fontSize: 16,
                            fontWeight: 800,
                            letterSpacing: '0.25em',
                            textAlign: 'center',
                            outline: 'none',
                            boxSizing: 'border-box'
                          }}
                        />
                      </div>

                      {ratingOtpError && (
                        <p style={{ margin: '0 0 10px', fontSize: 12, color: '#f87171' }}>{ratingOtpError}</p>
                      )}
                    </div>
                  </div>
                )}

                {/* Wizard Bottom Navigation Buttons */}
                <div style={{ display: 'flex', gap: 10, marginTop: 'auto', paddingTop: 14, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                  {ratingStep > 1 && (
                    <button
                      type="button"
                      onClick={() => setRatingStep(prev => prev - 1)}
                      style={{
                        padding: '12px 18px',
                        background: 'rgba(255,255,255,0.08)',
                        border: 'none',
                        borderRadius: 12,
                        color: '#cbd5e1',
                        fontSize: 13.5,
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6
                      }}
                    >
                      <ArrowLeft size={16} /> Back
                    </button>
                  )}

                  {ratingStep < 6 && (
                    <button
                      type="button"
                      disabled={!(rateScores as any)[`q${ratingStep}`]}
                      onClick={() => setRatingStep(prev => prev + 1)}
                      style={{
                        flex: 1,
                        padding: '12px 18px',
                        background: (rateScores as any)[`q${ratingStep}`] ? '#059669' : 'rgba(255,255,255,0.1)',
                        border: 'none',
                        borderRadius: 12,
                        color: '#ffffff',
                        fontSize: 14,
                        fontWeight: 800,
                        cursor: (rateScores as any)[`q${ratingStep}`] ? 'pointer' : 'not-allowed',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6
                      }}
                    >
                      Next Question →
                    </button>
                  )}

                  {ratingStep === 6 && (
                    <button
                      type="button"
                      onClick={() => setRatingStep(7)}
                      style={{
                        flex: 1,
                        padding: '12px 18px',
                        background: '#059669',
                        border: 'none',
                        borderRadius: 12,
                        color: '#ffffff',
                        fontSize: 14,
                        fontWeight: 800,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6
                      }}
                    >
                      Verify &amp; Submit →
                    </button>
                  )}

                  {ratingStep === 7 && (
                    <button
                      type="button"
                      disabled={isSubmittingRating}
                      onClick={() => handleSubmitRating()}
                      style={{
                        flex: 1,
                        padding: '12px 18px',
                        background: '#059669',
                        border: 'none',
                        borderRadius: 12,
                        color: '#ffffff',
                        fontSize: 14,
                        fontWeight: 800,
                        cursor: isSubmittingRating ? 'wait' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6,
                        boxShadow: '0 4px 14px rgba(5, 150, 105, 0.4)'
                      }}
                    >
                      {isSubmittingRating ? 'Verifying & Submitting...' : 'Confirm & Submit Rating ✓'}
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: QR SCAN / LOOKUP MODAL */}
      {/* ========================================================================= */}
      {showQrScanModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.75)',
          backdropFilter: 'blur(6px)',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 16
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: 20,
            maxWidth: 440,
            width: '100%',
            padding: 24,
            boxShadow: '0 25px 60px rgba(0,0,0,0.3)',
            position: 'relative'
          }}>
            <button
              type="button"
              onClick={() => setShowQrScanModal(false)}
              style={{
                position: 'absolute',
                top: 16,
                right: 16,
                background: '#f1f5f9',
                border: 'none',
                borderRadius: '50%',
                width: 32,
                height: 32,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#64748b'
              }}
            >
              <X size={18} />
            </button>
            <div style={{ textAlign: 'center', marginBottom: 20 }}>
              <div style={{
                width: 52,
                height: 52,
                borderRadius: 14,
                background: 'rgba(16, 185, 129, 0.12)',
                color: '#059669',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 12px'
              }}>
                <QrCode size={28} />
              </div>
              <h3 style={{ margin: '0 0 6px', fontSize: 20, fontWeight: 900, color: '#0F2922' }}>
                Scan Table QR
              </h3>
              <p style={{ margin: 0, fontSize: 13.5, color: '#64748B' }}>
                Enter the QR code number or table code on your dining standee:
              </p>
            </div>

            <form onSubmit={e => { e.preventDefault(); handleQrLookup(inputQrCode); }}>
              <input
                type="text"
                autoFocus
                placeholder="E.g. Table QR #02 or the-table"
                value={inputQrCode}
                onChange={e => setInputQrCode(e.target.value)}
                style={{
                  width: '100%',
                  padding: '12px 14px',
                  borderRadius: 10,
                  border: '1.5px solid #CBD5E1',
                  fontSize: 15,
                  fontWeight: 600,
                  outline: 'none',
                  boxSizing: 'border-box',
                  marginBottom: 12
                }}
              />
              {qrSearchError && (
                <div style={{ color: '#dc2626', fontSize: 12.5, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <AlertCircle size={14} />
                  <span>{qrSearchError}</span>
                </div>
              )}
              <button
                type="submit"
                style={{
                  width: '100%',
                  padding: '12px',
                  borderRadius: 10,
                  background: '#059669',
                  color: '#ffffff',
                  border: 'none',
                  fontSize: 14,
                  fontWeight: 800,
                  cursor: 'pointer'
                }}
              >
                Find &amp; Rate Restaurant →
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: ADD RESTAURANT MODAL */}
      {/* ========================================================================= */}
      {showAddModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.75)',
          backdropFilter: 'blur(6px)',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 16
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: 20,
            maxWidth: 460,
            width: '100%',
            padding: 24,
            boxShadow: '0 25px 60px rgba(0,0,0,0.3)',
            position: 'relative'
          }}>
            <button
              type="button"
              onClick={() => setShowAddModal(false)}
              style={{
                position: 'absolute',
                top: 16,
                right: 16,
                background: '#f1f5f9',
                border: 'none',
                borderRadius: '50%',
                width: 32,
                height: 32,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#64748b'
              }}
            >
              <X size={18} />
            </button>
            <h3 style={{ margin: '0 0 6px', fontSize: 20, fontWeight: 900, color: '#0F2922' }}>
              Add a Restaurant / Club
            </h3>
            <p style={{ margin: '0 0 18px', fontSize: 13, color: '#64748B' }}>
              Can&apos;t find your restaurant, club, or dining spot? Add it to FoodSafe365 to start sharing safety feedback.
            </p>
            <form onSubmit={handleAddRestaurant}>
              <div style={{ marginBottom: 12 }}>
                <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                  Restaurant / Club Name
                </label>
                <input
                  type="text"
                  placeholder="E.g. Bombay Gymkhana, Mocambo, or Biryani Blues"
                  value={newRestName}
                  onChange={e => setNewRestName(e.target.value)}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1.5px solid #CBD5E1', fontSize: 14, boxSizing: 'border-box' }}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                    City
                  </label>
                  <select
                    value={newRestCity}
                    onChange={e => setNewRestCity(e.target.value)}
                    style={{ width: '100%', padding: '10px 8px', borderRadius: 8, border: '1.5px solid #CBD5E1', fontSize: 13.5 }}
                  >
                    <option value="mumbai">Mumbai</option>
                    <option value="kolkata">Kolkata</option>
                    <option value="delhi">New Delhi</option>
                    <option value="hyderabad">Hyderabad</option>
                    <option value="bengaluru">Bengaluru</option>
                    <option value="pune">Pune</option>
                    <option value="jaipur">Jaipur</option>
                    <option value="other">Other City</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                    Neighborhood
                  </label>
                  <input
                    type="text"
                    placeholder="E.g. Colaba, Bandra"
                    value={newRestLocation}
                    onChange={e => setNewRestLocation(e.target.value)}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1.5px solid #CBD5E1', fontSize: 14, boxSizing: 'border-box' }}
                  />
                </div>
              </div>
              {addError && (
                <div style={{ color: '#dc2626', fontSize: 12.5, marginBottom: 10 }}>{addError}</div>
              )}
              <button
                type="submit"
                style={{
                  width: '100%',
                  padding: '12px',
                  borderRadius: 10,
                  background: '#059669',
                  color: '#ffffff',
                  border: 'none',
                  fontSize: 14,
                  fontWeight: 800,
                  cursor: 'pointer'
                }}
              >
                Add Restaurant / Club &amp; Show Profile →
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: KITCHEN SAFETY RECORD (Screen 4: Timestamped checks, 7-day dots, WhatsApp share) */}
      {/* ========================================================================= */}
      {passportModalRestaurant && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.75)',
          backdropFilter: 'blur(6px)',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 16
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: 22,
            maxWidth: 520,
            width: '100%',
            maxHeight: '92vh',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '0 25px 60px rgba(0,0,0,0.3)',
            overflow: 'hidden',
            position: 'relative'
          }}>
            {/* Modal Header */}
            <div style={{
              background: 'linear-gradient(135deg, #064E3B 0%, #065F46 100%)',
              padding: '20px 22px',
              color: '#ffffff',
              position: 'relative'
            }}>
              <button
                type="button"
                onClick={() => setPassportModalRestaurant(null)}
                style={{
                  position: 'absolute',
                  top: 16,
                  right: 16,
                  background: 'rgba(255,255,255,0.2)',
                  border: 'none',
                  borderRadius: '50%',
                  width: 30,
                  height: 30,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#ffffff'
                }}
              >
                <X size={16} />
              </button>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'rgba(255,255,255,0.2)', padding: '3px 10px', borderRadius: 9999, fontSize: 11, fontWeight: 800, marginBottom: 6 }}>
                <ShieldCheck size={14} />
                <span>VERIFIED KITCHEN RECORD</span>
              </div>
              <h3 style={{ margin: 0, fontSize: 21, fontWeight: 900 }}>
                {passportModalRestaurant.name}
              </h3>
              <p style={{ margin: '3px 0 0', fontSize: 12.5, opacity: 0.9 }}>
                {passportModalRestaurant.location} · FSSAI Lic #11524012000492
              </p>
            </div>

            <div style={{ padding: 22, overflowY: 'auto' }}>
              {/* Today's Verification Status Banner */}
              <div style={{
                background: '#ECFDF5',
                border: '1.5px solid #A7F3D0',
                borderRadius: 14,
                padding: '12px 14px',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                marginBottom: 18
              }}>
                <div style={{
                  width: 36,
                  height: 36,
                  borderRadius: '50%',
                  background: '#10B981',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <Check size={20} />
                </div>
                <div>
                  <strong style={{ display: 'block', fontSize: 13.5, color: '#065F46' }}>
                    Kitchen Verified Active Today
                  </strong>
                  <span style={{ fontSize: 12, color: '#047857' }}>
                    Morning hygiene ritual completed at {passportModalRestaurant.lastCheck || '09:15 AM'}
                  </span>
                </div>
              </div>

              {/* 4 Timestamped Food Safety Checks */}
              <div style={{ marginBottom: 18 }}>
                <span style={{ display: 'block', fontSize: 12, fontWeight: 800, textTransform: 'uppercase', color: '#64748B', letterSpacing: '0.05em', marginBottom: 10 }}>
                  Today's Timestamped Kitchen Logs
                </span>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                  {[
                    { icon: '❄️', title: 'Walk-in Chiller & Refrigeration', value: '3.2°C', norm: 'Safe limit: ≤ 5°C', time: '09:15 AM' },
                    { icon: '🍳', title: 'Deep Fryer Cooking Oil (TPM)', value: '14% TPM', norm: 'FSSAI limit: ≤ 25%', time: '11:30 AM' },
                    { icon: '💧', title: 'Purified Drinking Water TDS', value: '85 ppm', norm: 'RO Serviced May 2026', time: '08:45 AM' },
                    { icon: '🧼', title: 'Pest Audit & Area Sanitization', value: 'Intact & Cleared', norm: 'Weekly audit current', time: 'Yesterday' }
                  ].map((item, idx) => (
                    <div
                      key={idx}
                      style={{
                        background: '#F8FAF6',
                        border: '1px solid #E2E8F0',
                        borderRadius: 12,
                        padding: '10px 14px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 10
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span style={{ fontSize: 20 }}>{item.icon}</span>
                        <div>
                          <strong style={{ display: 'block', fontSize: 13, color: '#0F2922' }}>{item.title}</strong>
                          <span style={{ fontSize: 11.5, color: '#64748B' }}>{item.norm} · Logged {item.time}</span>
                        </div>
                      </div>
                      <span style={{
                        background: '#D1FAE5',
                        color: '#065F46',
                        padding: '3px 8px',
                        borderRadius: 6,
                        fontSize: 12,
                        fontWeight: 800,
                        whiteSpace: 'nowrap'
                      }}>
                        {item.value} ✓
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* 7-Day Compliance History (The Dots) */}
              <div style={{
                background: '#F1F5F9',
                borderRadius: 14,
                padding: '14px 16px',
                marginBottom: 20
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <span style={{ fontSize: 12.5, fontWeight: 700, color: '#334155' }}>
                    7-Day Compliance History
                  </span>
                  <span style={{ fontSize: 12, fontWeight: 800, color: '#059669' }}>
                    7 / 7 Days Active (100%)
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, i) => (
                    <div key={day} style={{ textAlign: 'center' }}>
                      <div style={{
                        width: 22,
                        height: 22,
                        borderRadius: '50%',
                        background: '#059669',
                        color: '#ffffff',
                        fontSize: 11,
                        fontWeight: 800,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        margin: '0 auto 4px'
                      }}>
                        ✓
                      </div>
                      <span style={{ fontSize: 10.5, fontWeight: 700, color: '#64748B' }}>{day}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Buttons: WhatsApp Share & Rate */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <a
                  href={`https://api.whatsapp.com/send?text=${encodeURIComponent(`Check the verified daily kitchen safety record of ${passportModalRestaurant.name} before you eat: https://foodsafe365.in`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    background: '#25D366',
                    color: '#ffffff',
                    padding: '13px',
                    borderRadius: 12,
                    textDecoration: 'none',
                    fontSize: 14,
                    fontWeight: 800,
                    boxShadow: '0 4px 12px rgba(37, 211, 102, 0.3)'
                  }}
                >
                  <Share2 size={18} />
                  <span>Share Kitchen Record on WhatsApp</span>
                </a>

                <button
                  type="button"
                  onClick={() => {
                    const r = passportModalRestaurant;
                    setPassportModalRestaurant(null);
                    handleInitiateRating(r);
                  }}
                  style={{
                    background: '#0F2922',
                    color: '#ffffff',
                    padding: '12px',
                    borderRadius: 12,
                    border: 'none',
                    fontSize: 13.5,
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  ★ Rate Safety at {passportModalRestaurant.name}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div style={{
          position: 'fixed',
          bottom: 24,
          left: '50%',
          transform: 'translateX(-50%)',
          background: '#0F2922',
          color: '#ffffff',
          padding: '12px 20px',
          borderRadius: 9999,
          fontSize: 13.5,
          fontWeight: 700,
          boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
          zIndex: 10000,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          maxWidth: '90vw',
          textAlign: 'center'
        }}>
          <span>{toastMessage}</span>
        </div>
      )}
    </main>
  );
}
