import Purchases from "@revenuecat/purchases-js";

class RevenueCatService {
  constructor() {
    this.isInitialized = false;
  }

  // Initialize RevenueCat
  async initialize(userId = null) {
    try {
      if (this.isInitialized) return;
      
      await Purchases.configure("YOUR_REVENUECAT_API_KEY", userId);
      this.isInitialized = true;
      
      console.log("RevenueCat initialized successfully");
    } catch (error) {
      console.error("RevenueCat initialization error:", error);
      throw error;
    }
  }

  // Check if user has pro subscription
  async checkProSubscription() {
    try {
      if (!this.isInitialized) {
        throw new Error("RevenueCat not initialized");
      }
      
      const customerInfo = await Purchases.getCustomerInfo();
      const hasProAccess = customerInfo.entitlements.active["pro"] !== undefined;
      
      return {
        hasProAccess,
        customerInfo,
        subscriptionStatus: hasProAccess ? 'active' : 'inactive'
      };
    } catch (error) {
      console.error("Error checking subscription:", error);
      return {
        hasProAccess: false,
        customerInfo: null,
        subscriptionStatus: 'error'
      };
    }
  }

  // Get available subscription offerings
  async getOfferings() {
    try {
      if (!this.isInitialized) {
        throw new Error("RevenueCat not initialized");
      }
      
      const offerings = await Purchases.getOfferings();
      return {
        current: offerings.current,
        all: offerings.all
      };
    } catch (error) {
      console.error("Error getting offerings:", error);
      throw error;
    }
  }

  // Purchase a subscription package
  async purchasePackage(rcPackage) {
    try {
      if (!this.isInitialized) {
        throw new Error("RevenueCat not initialized");
      }
      
      const { customerInfo, productIdentifier } = await Purchases.purchasePackage(rcPackage);
      const hasProAccess = customerInfo.entitlements.active["pro"] !== undefined;
      
      return {
        success: true,
        hasProAccess,
        customerInfo,
        productIdentifier
      };
    } catch (error) {
      if (error.userCancelled) {
        return {
          success: false,
          cancelled: true,
          error: 'User cancelled purchase'
        };
      }
      
      console.error("Purchase error:", error);
      return {
        success: false,
        cancelled: false,
        error: error.message || 'Purchase failed'
      };
    }
  }

  // Restore purchases
  async restorePurchases() {
    try {
      if (!this.isInitialized) {
        throw new Error("RevenueCat not initialized");
      }
      
      const customerInfo = await Purchases.restorePurchases();
      const hasProAccess = customerInfo.entitlements.active["pro"] !== undefined;
      
      return {
        success: true,
        hasProAccess,
        customerInfo
      };
    } catch (error) {
      console.error("Restore purchases error:", error);
      return {
        success: false,
        error: error.message || 'Failed to restore purchases'
      };
    }
  }

  // Get customer info
  async getCustomerInfo() {
    try {
      if (!this.isInitialized) {
        throw new Error("RevenueCat not initialized");
      }
      
      const customerInfo = await Purchases.getCustomerInfo();
      return customerInfo;
    } catch (error) {
      console.error("Error getting customer info:", error);
      throw error;
    }
  }

  // Set user attributes for targeting
  async setUserAttributes(attributes) {
    try {
      if (!this.isInitialized) {
        throw new Error("RevenueCat not initialized");
      }
      
      await Purchases.setAttributes(attributes);
    } catch (error) {
      console.error("Error setting user attributes:", error);
    }
  }

  // Log in user (when switching from anonymous)
  async logIn(userId) {
    try {
      if (!this.isInitialized) {
        throw new Error("RevenueCat not initialized");
      }
      
      const { customerInfo, created } = await Purchases.logIn(userId);
      return { customerInfo, created };
    } catch (error) {
      console.error("Error logging in user:", error);
      throw error;
    }
  }

  // Log out user
  async logOut() {
    try {
      if (!this.isInitialized) {
        throw new Error("RevenueCat not initialized");
      }
      
      const customerInfo = await Purchases.logOut();
      return customerInfo;
    } catch (error) {
      console.error("Error logging out user:", error);
      throw error;
    }
  }

  // Check if feature is available (pro vs free)
  checkFeatureAccess(feature, hasProAccess) {
    const freeFeatures = {
      basicProfile: true,
      dailyIceBreakers: 3,
      buddyMatches: 'limited',
      basicChat: true,
      basicChallenges: true
    };

    const proFeatures = {
      advancedProfile: true,
      unlimitedIceBreakers: true,
      advancedMatching: true,
      priorityChat: true,
      exclusiveChallenges: true,
      progressTracking: true
    };

    if (hasProAccess) {
      return { hasAccess: true, isPremium: true };
    }

    if (feature in freeFeatures) {
      return { 
        hasAccess: true, 
        isPremium: false,
        limitation: freeFeatures[feature]
      };
    }

    return { 
      hasAccess: false, 
      isPremium: true,
      requiresUpgrade: true
    };
  }
}

// Create singleton instance
const revenueCat = new RevenueCatService();
export default revenueCat;

// Named exports for convenience
export {
  revenueCat as RevenueCatService
};

// Convenience function for checking entitlements (used by App.jsx)
export const checkEntitlements = async () => {
  try {
    // Auto-initialize if not already done
    if (!revenueCat.isInitialized) {
      await revenueCat.initialize();
    }
    
    const result = await revenueCat.checkProSubscription();
    return result.hasProAccess;
  } catch (error) {
    console.error("Error checking entitlements:", error);
    return false; // Default to free user on error
  }
};