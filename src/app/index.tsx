
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import * as Location from "expo-location";

import { Cafe } from "../types/cafe";
import { getNearbyCafes } from "../services/cafeService";

type FilterType = "all" | "nearby" | "favorite";

interface UserCoordinates {
  latitude: number;
  longitude: number;
}

// Chuyển tọa độ GPS thành tên khu vực
async function getAreaName(
  latitude: number,
  longitude: number
): Promise<string> {
  try {
    const addresses = await Location.reverseGeocodeAsync({
      latitude,
      longitude,
    });

    if (!addresses || addresses.length === 0) {
      return "Chưa xác định được khu vực";
    }

    const address = addresses[0];

    // Lấy các thành phần địa chỉ có sẵn
    const parts = [
      address.district,
      address.subregion,
      address.city,
      address.region,
    ].filter(
      (part): part is string => Boolean(part && part.trim())
    );

    // Loại bỏ thành phần bị lặp
    const uniqueParts = [...new Set(parts)];

    if (uniqueParts.length > 0) {
      return uniqueParts.join(", ");
    }

    return address.name || "Chưa xác định được khu vực";
  } catch (error) {
    console.warn("Reverse geocoding error:", error);
    return "Không thể tra cứu tên khu vực";
  }
}

export default function HomeScreen() {
  const [cafes, setCafes] = useState<Cafe[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);

  const [searchText, setSearchText] = useState("");
  const [activeFilter, setActiveFilter] =
    useState<FilterType>("all");

  const [userLocation, setUserLocation] =
    useState<UserCoordinates | null>(null);

  const [areaName, setAreaName] = useState(
    "Đang xác định khu vực..."
  );

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // =========================================
  // GPS + REVERSE GEOCODING + CAFE API
  // =========================================

  const loadNearbyCafes = useCallback(
    async (isRefresh = false) => {
      try {
        if (isRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        setErrorMessage("");

        const gpsEnabled =
          await Location.hasServicesEnabledAsync();

        if (!gpsEnabled) {
          throw new Error(
            "Dịch vụ định vị đang tắt. Hãy bật GPS."
          );
        }

        const permission =
          await Location.requestForegroundPermissionsAsync();

        if (!permission.granted) {
          throw new Error(
            "Coffee Finder chưa được cấp quyền truy cập vị trí."
          );
        }

        let location: Location.LocationObject;

        try {
          location = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          });
        } catch (gpsError) {
          console.warn("GPS mới không khả dụng:", gpsError);

          const lastLocation =
            await Location.getLastKnownPositionAsync();

          if (!lastLocation) {
            throw new Error(
              "Không lấy được vị trí. Vui lòng thử lại."
            );
          }

          location = lastLocation;
        }

        const latitude = location.coords.latitude;
        const longitude = location.coords.longitude;

        if (
          !Number.isFinite(latitude) ||
          !Number.isFinite(longitude)
        ) {
          throw new Error("Tọa độ GPS không hợp lệ.");
        }

        setUserLocation({ latitude, longitude });

        console.log("GPS:", latitude, longitude);

        // Tra cứu tên khu vực từ tọa độ
        const area = await getAreaName(latitude, longitude);

        setAreaName(area);

        console.log("Khu vực hiện tại:", area);

        // Tìm quán cà phê trong bán kính 3 km
        const result = await getNearbyCafes(
          latitude,
          longitude,
          3000
        );

        setCafes(result);

        console.log("Số quán tìm được:", result.length);
      } catch (error) {
        console.error("Coffee Finder error:", error);

        setErrorMessage(
          error instanceof Error
            ? error.message
            : "Đã xảy ra lỗi không xác định."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    []
  );

  useEffect(() => {
    loadNearbyCafes();
  }, [loadNearbyCafes]);

  // =========================================
  // FAVORITES
  // =========================================

  const toggleFavorite = (id: string) => {
    setFavorites((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    );
  };

  // =========================================
  // SEARCH + FILTER + SORT
  // =========================================

  const filteredCafes = useMemo(() => {
    let result = [...cafes];

    const keyword = searchText.trim().toLowerCase();

    if (keyword) {
      result = result.filter(
        (cafe) =>
          cafe.name.toLowerCase().includes(keyword) ||
          cafe.address.toLowerCase().includes(keyword)
      );
    }

    if (activeFilter === "nearby") {
      result = result.filter(
        (cafe) => cafe.distance <= 1
      );
    }

    if (activeFilter === "favorite") {
      result = result.filter(
        (cafe) => favorites.includes(cafe.id)
      );
    }

    return result.sort(
      (a, b) => a.distance - b.distance
    );
  }, [cafes, searchText, activeFilter, favorites]);

  const formatDistance = (distance: number) => {
    if (distance < 1) {
      return `${Math.round(distance * 1000)} m`;
    }

    return `${distance.toFixed(2)} km`;
  };

  // =========================================
  // CAFE CARD
  // =========================================

  const renderCafe = ({ item }: { item: Cafe }) => {
    const isFavorite = favorites.includes(item.id);

    return (
      <View style={styles.cafeCard}>
        <View style={styles.cafeVisual}>
          <View style={styles.visualGlow} />
          <Text style={styles.cafeEmoji}>☕</Text>
          <Text style={styles.visualLabel}>CAFE</Text>
        </View>

        <View style={styles.cafeInfo}>
          <View style={styles.cafeTitleRow}>
            <Text
              style={styles.cafeName}
              numberOfLines={2}
            >
              {item.name}
            </Text>

            <Pressable
              onPress={() => toggleFavorite(item.id)}
              style={styles.favoriteButton}
            >
              <Text
                style={[
                  styles.favoriteIcon,
                  isFavorite && styles.favoriteActive,
                ]}
              >
                {isFavorite ? "♥" : "♡"}
              </Text>
            </Pressable>
          </View>

          <Text
            style={styles.cafeAddress}
            numberOfLines={2}
          >
            {item.address}
          </Text>

          <View style={styles.cardBottom}>
            <View style={styles.distanceBadge}>
              <Text style={styles.distanceIcon}>⌖</Text>
              <Text style={styles.distanceText}>
                {formatDistance(item.distance)}
              </Text>
            </View>

            <Text style={styles.categoryText}>
              {item.category}
            </Text>
          </View>

          {item.openingHours ? (
            <Text style={styles.openingHours}>
              ◷ {item.openingHours}
            </Text>
          ) : null}
        </View>
      </View>
    );
  };

  // =========================================
  // EMPTY STATE
  // =========================================

  const renderEmpty = () => {
    if (loading) {
      return (
        <View style={styles.emptyContainer}>
          <ActivityIndicator
            size="large"
            color="#35D9E8"
          />
          <Text style={styles.emptyTitle}>
            SCANNING NEARBY CAFES
          </Text>
          <Text style={styles.emptyDescription}>
            Đang xác định vị trí và tìm địa điểm...
          </Text>
        </View>
      );
    }

    if (errorMessage) {
      return (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyEmoji}>⚠</Text>
          <Text style={styles.emptyTitle}>
            CONNECTION ERROR
          </Text>
          <Text style={styles.emptyDescription}>
            {errorMessage}
          </Text>

          <Pressable
            style={styles.retryButton}
            onPress={() => loadNearbyCafes()}
          >
            <Text style={styles.retryText}>
              THỬ LẠI
            </Text>
          </Pressable>
        </View>
      );
    }

    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyEmoji}>⌕</Text>
        <Text style={styles.emptyTitle}>
          NO RESULTS FOUND
        </Text>
        <Text style={styles.emptyDescription}>
          Không tìm thấy quán phù hợp với bộ lọc hiện tại.
        </Text>
      </View>
    );
  };

  // =========================================
  // MAIN UI
  // =========================================

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />

      <FlatList
        data={filteredCafes}
        renderItem={renderCafe}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={renderEmpty}
        refreshing={refreshing}
        onRefresh={() => loadNearbyCafes(true)}
        ListHeaderComponent={
          <View>
            {/* TOP NAVIGATION */}
            <View style={styles.topBar}>
              <View style={styles.brandContainer}>
                <View style={styles.brandSymbol}>
                  <Text style={styles.brandSymbolText}>C</Text>
                </View>

                <View>
                  <Text style={styles.brandName}>
                    COFFEE FINDER
                  </Text>
                  <Text style={styles.brandCaption}>
                    SMART DISCOVERY SYSTEM
                  </Text>
                </View>
              </View>

              <View style={styles.liveBadge}>
                <View style={styles.liveDot} />
                <Text style={styles.liveText}>LIVE</Text>
              </View>
            </View>

            {/* HERO */}
            <View style={styles.hero}>
              <Text style={styles.heroEyebrow}>
                DISCOVER YOUR NEXT STOP
              </Text>

              <Text style={styles.heroTitle}>
                Find your
                {"\n"}
                <Text style={styles.heroAccent}>
                  perfect coffee.
                </Text>
              </Text>

              <Text style={styles.heroDescription}>
                Khám phá những không gian cà phê
                tuyệt vời xung quanh bạn.
              </Text>

              <View style={styles.heroDecoration}>
                <View style={styles.orbitOuter} />
                <View style={styles.orbitInner} />
                <View style={styles.orbitCore}>
                  <Text style={styles.orbitIcon}>☕</Text>
                </View>
                <View style={styles.orbitPoint} />
              </View>
            </View>

            {/* LOCATION PANEL */}
            <View style={styles.locationPanel}>
              <View style={styles.locationTop}>
                <View style={styles.locationIconBox}>
                  <Text style={styles.locationIcon}>⌖</Text>
                </View>

                <View style={styles.locationInfo}>
                  <Text style={styles.locationCaption}>
                    YOUR CURRENT AREA
                  </Text>

                  <Text
                    style={styles.locationName}
                    numberOfLines={2}
                  >
                    {areaName}
                  </Text>
                </View>

                <Pressable
                  style={styles.refreshButton}
                  onPress={() => loadNearbyCafes(true)}
                  disabled={refreshing}
                >
                  {refreshing ? (
                    <ActivityIndicator
                      color="#35D9E8"
                      size="small"
                    />
                  ) : (
                    <Text style={styles.refreshIcon}>↻</Text>
                  )}
                </Pressable>
              </View>

              <View style={styles.locationDivider} />

              <View style={styles.locationBottom}>
                <View style={styles.gpsStatus}>
                  <View style={styles.gpsDot} />
                  <Text style={styles.gpsStatusText}>
                    GPS POSITION ACTIVE
                  </Text>
                </View>

                <Text style={styles.locationRadius}>
                  RANGE: 3 KM
                </Text>
              </View>
            </View>

            {/* STATISTICS */}
            <View style={styles.statsRow}>
              <View style={styles.statCard}>
                <Text style={styles.statValue}>
                  {cafes.length}
                </Text>
                <Text style={styles.statLabel}>
                  DISCOVERED
                </Text>
              </View>

              <View style={styles.statLine} />

              <View style={styles.statCard}>
                <Text style={styles.statValue}>
                  {
                    cafes.filter(
                      (cafe) => cafe.distance <= 1
                    ).length
                  }
                </Text>
                <Text style={styles.statLabel}>
                  NEARBY 1 KM
                </Text>
              </View>

              <View style={styles.statLine} />

              <View style={styles.statCard}>
                <Text style={styles.statValue}>
                  {favorites.length}
                </Text>
                <Text style={styles.statLabel}>
                  FAVORITES
                </Text>
              </View>
            </View>

            {/* SEARCH */}
            <View style={styles.searchSection}>
              <Text style={styles.sectionEyebrow}>
                SEARCH DATABASE
              </Text>

              <View style={styles.searchBox}>
                <Text style={styles.searchIcon}>⌕</Text>

                <TextInput
                  style={styles.searchInput}
                  placeholder="Tìm tên quán, địa chỉ..."
                  placeholderTextColor="#758596"
                  value={searchText}
                  onChangeText={setSearchText}
                  returnKeyType="search"
                />

                {searchText.length > 0 && (
                  <Pressable
                    onPress={() => setSearchText("")}
                  >
                    <Text style={styles.clearSearch}>×</Text>
                  </Pressable>
                )}
              </View>
            </View>

            {/* FILTER */}
            <View style={styles.filterSection}>
              <View style={styles.sectionHeading}>
                <Text style={styles.sectionTitle}>
                  Explore places
                </Text>
                <Text style={styles.sectionIndex}>
                  01 / DISCOVER
                </Text>
              </View>

              <View style={styles.filterRow}>
                <FilterChip
                  title="Tất cả"
                  active={activeFilter === "all"}
                  onPress={() => setActiveFilter("all")}
                />

                <FilterChip
                  title="Gần tôi"
                  active={activeFilter === "nearby"}
                  onPress={() => setActiveFilter("nearby")}
                />

                <FilterChip
                  title="Yêu thích"
                  active={activeFilter === "favorite"}
                  onPress={() => setActiveFilter("favorite")}
                />
              </View>
            </View>

            {/* LIST TITLE */}
            <View style={styles.resultHeader}>
              <View>
                <Text style={styles.resultTitle}>
                  Nearby locations
                </Text>
                <Text style={styles.resultSubtitle}>
                  Địa điểm được sắp xếp theo khoảng cách
                </Text>
              </View>

              <View style={styles.resultCounter}>
                <Text style={styles.resultCounterText}>
                  {filteredCafes.length}
                </Text>
              </View>
            </View>
          </View>
        }
        ListFooterComponent={
          <View style={styles.footer}>
            <Text style={styles.footerLine}>
              ━━━━━━━━━━━━━━━━━━━━━
            </Text>
            <Text style={styles.footerBrand}>
              COFFEE FINDER / SMART CITY
            </Text>
            <Text style={styles.footerSource}>
              POWERED BY OPENSTREETMAP
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

// =========================================
// FILTER CHIP
// =========================================

interface FilterChipProps {
  title: string;
  active: boolean;
  onPress: () => void;
}

function FilterChip({
  title,
  active,
  onPress,
}: FilterChipProps) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.filterChip,
        active && styles.filterChipActive,
      ]}
    >
      <Text
        style={[
          styles.filterChipText,
          active && styles.filterChipTextActive,
        ]}
      >
        {title}
      </Text>
    </Pressable>
  );
}


const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F5F0E7",
  },

  listContent: {
    flexGrow: 1,
    paddingBottom: 25,
  },

  // HEADER
  topBar: {
    paddingHorizontal: 24,
    paddingTop: 18,
    paddingBottom: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  brandContainer: {
    flexDirection: "row",
    alignItems: "center",
  },

  brandSymbol: {
    width: 47,
    height: 47,
    borderRadius: 2,
    backgroundColor: "#263C32",
    borderWidth: 1,
    borderColor: "#B99A68",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },

  brandSymbolText: {
    color: "#D9BE8B",
    fontSize: 27,
    fontWeight: "400",
    fontFamily: "serif",
  },

  brandName: {
    color: "#263C32",
    fontSize: 13,
    fontWeight: "800",
    letterSpacing: 2.2,
  },

  brandCaption: {
    color: "#9B8666",
    fontSize: 8,
    letterSpacing: 1.6,
    marginTop: 5,
  },

  liveBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 2,
    backgroundColor: "#E8E1D4",
    borderWidth: 1,
    borderColor: "#D6C7AA",
  },

  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 5,
    backgroundColor: "#67836B",
    marginRight: 6,
  },

  liveText: {
    color: "#536C55",
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 1.3,
  },

  // HERO
  hero: {
    paddingHorizontal: 25,
    paddingTop: 29,
    paddingBottom: 35,
    minHeight: 240,
    overflow: "hidden",
    backgroundColor: "#263C32",
  },

  heroEyebrow: {
    color: "#D2B783",
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 2.5,
  },

  heroTitle: {
    color: "#F7F1E7",
    fontSize: 37,
    fontWeight: "400",
    fontFamily: "serif",
    lineHeight: 45,
    marginTop: 17,
    zIndex: 2,
  },

  heroAccent: {
    color: "#D9BD88",
    fontStyle: "italic",
  },

  heroDescription: {
    maxWidth: 245,
    color: "#D0D2C5",
    fontSize: 12,
    lineHeight: 20,
    marginTop: 13,
  },

  heroDecoration: {
    position: "absolute",
    width: 150,
    height: 150,
    right: -15,
    top: 48,
    alignItems: "center",
    justifyContent: "center",
  },

  orbitOuter: {
    position: "absolute",
    width: 140,
    height: 140,
    borderRadius: 80,
    borderWidth: 1,
    borderColor: "#A58D62",
  },

  orbitInner: {
    position: "absolute",
    width: 102,
    height: 102,
    borderRadius: 60,
    borderWidth: 1,
    borderColor: "#74836C",
    borderStyle: "dashed",
  },

  orbitCore: {
    width: 68,
    height: 68,
    borderRadius: 35,
    backgroundColor: "#344E40",
    borderWidth: 1,
    borderColor: "#C5A66D",
    alignItems: "center",
    justifyContent: "center",
  },

  orbitIcon: {
    fontSize: 30,
  },

  orbitPoint: {
    position: "absolute",
    right: 20,
    top: 25,
    width: 9,
    height: 9,
    borderRadius: 6,
    backgroundColor: "#D8B979",
  },

  // LOCATION
  locationPanel: {
    marginHorizontal: 20,
    marginTop: 19,
    padding: 16,
    borderRadius: 4,
    backgroundColor: "#FFFCF6",
    borderWidth: 1,
    borderColor: "#DED2BD",
  },

  locationTop: {
    flexDirection: "row",
    alignItems: "center",
  },

  locationIconBox: {
    width: 44,
    height: 44,
    borderRadius: 2,
    backgroundColor: "#EAE4D8",
    borderWidth: 1,
    borderColor: "#D6C6A7",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },

  locationIcon: {
    fontSize: 25,
    color: "#8B7048",
  },

  locationInfo: {
    flex: 1,
  },

  locationCaption: {
    fontSize: 8,
    color: "#9A8055",
    fontWeight: "900",
    letterSpacing: 1.7,
  },

  locationName: {
    color: "#293D32",
    fontSize: 14,
    fontWeight: "700",
    fontFamily: "serif",
    marginTop: 6,
  },

  refreshButton: {
    width: 39,
    height: 39,
    borderRadius: 2,
    backgroundColor: "#293F33",
    borderWidth: 1,
    borderColor: "#A98C5D",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
  },

  refreshIcon: {
    fontSize: 24,
    color: "#E5CC9C",
  },

  locationDivider: {
    height: 1,
    backgroundColor: "#E8DFD0",
    marginVertical: 14,
  },

  locationBottom: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  gpsStatus: {
    flexDirection: "row",
    alignItems: "center",
  },

  gpsDot: {
    width: 6,
    height: 6,
    borderRadius: 5,
    backgroundColor: "#66846B",
    marginRight: 7,
  },

  gpsStatusText: {
    color: "#66846B",
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 1,
  },

  locationRadius: {
    color: "#9B896F",
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 1,
  },

  // STATISTICS
  statsRow: {
    marginHorizontal: 20,
    marginTop: 15,
    paddingVertical: 18,
    borderRadius: 3,
    backgroundColor: "#EAE3D7",
    borderWidth: 1,
    borderColor: "#DDD1BE",
    flexDirection: "row",
    alignItems: "center",
  },

  statCard: {
    flex: 1,
    alignItems: "center",
  },

  statValue: {
    color: "#314A39",
    fontSize: 24,
    fontWeight: "400",
    fontFamily: "serif",
  },

  statLabel: {
    color: "#988365",
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 0.8,
    marginTop: 5,
  },

  statLine: {
    width: 1,
    height: 32,
    backgroundColor: "#D3C5AE",
  },

  // SEARCH
  searchSection: {
    marginHorizontal: 20,
    marginTop: 27,
  },

  sectionEyebrow: {
    color: "#9B8056",
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1.8,
    marginBottom: 11,
  },

  searchBox: {
    height: 53,
    borderRadius: 3,
    backgroundColor: "#FFFCF6",
    borderWidth: 1,
    borderColor: "#DED2BD",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
  },

  searchIcon: {
    color: "#92744A",
    fontSize: 25,
    marginRight: 10,
  },

  searchInput: {
    flex: 1,
    color: "#293D32",
    fontSize: 13,
  },

  clearSearch: {
    color: "#92744A",
    fontSize: 24,
    paddingHorizontal: 5,
  },

  // FILTER
  filterSection: {
    marginHorizontal: 20,
    marginTop: 29,
  },

  sectionHeading: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },

  sectionTitle: {
    color: "#293D32",
    fontSize: 21,
    fontWeight: "400",
    fontFamily: "serif",
  },

  sectionIndex: {
    color: "#A28B66",
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 1,
  },

  filterRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },

  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 2,
    backgroundColor: "#FFFCF6",
    borderWidth: 1,
    borderColor: "#DCCFBA",
  },

  filterChipActive: {
    backgroundColor: "#293F33",
    borderColor: "#293F33",
  },

  filterChipText: {
    color: "#8D795E",
    fontSize: 11,
    fontWeight: "700",
  },

  filterChipTextActive: {
    color: "#E8D5AC",
  },

  // RESULT HEADER
  resultHeader: {
    marginHorizontal: 21,
    marginTop: 29,
    marginBottom: 15,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  resultTitle: {
    color: "#293D32",
    fontSize: 20,
    fontWeight: "400",
    fontFamily: "serif",
  },

  resultSubtitle: {
    color: "#9A896F",
    fontSize: 10,
    marginTop: 5,
  },

  resultCounter: {
    width: 37,
    height: 37,
    borderRadius: 2,
    backgroundColor: "#293F33",
    borderWidth: 1,
    borderColor: "#B39868",
    justifyContent: "center",
    alignItems: "center",
  },

  resultCounterText: {
    color: "#E7D1A5",
    fontSize: 13,
    fontWeight: "800",
  },

  // CAFE CARD
  cafeCard: {
    flexDirection: "row",
    padding: 12,
    marginHorizontal: 20,
    marginBottom: 13,
    borderRadius: 3,
    backgroundColor: "#FFFCF6",
    borderWidth: 1,
    borderColor: "#E0D5C3",
  },

  cafeVisual: {
    width: 83,
    minHeight: 105,
    borderRadius: 2,
    backgroundColor: "#E9E0D0",
    borderWidth: 1,
    borderColor: "#D5C4A5",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },

  visualGlow: {
    position: "absolute",
    width: 70,
    height: 70,
    borderRadius: 40,
    backgroundColor: "#D8C7A9",
  },

  cafeEmoji: {
    fontSize: 34,
    zIndex: 1,
  },

  visualLabel: {
    color: "#8E7147",
    fontSize: 7,
    fontWeight: "900",
    letterSpacing: 1.5,
    marginTop: 8,
  },

  cafeInfo: {
    flex: 1,
    marginLeft: 12,
    justifyContent: "center",
  },

  cafeTitleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
  },

  cafeName: {
    flex: 1,
    color: "#293D32",
    fontSize: 14,
    fontWeight: "700",
    fontFamily: "serif",
    lineHeight: 20,
  },

  favoriteButton: {
    paddingLeft: 8,
    paddingBottom: 5,
  },

  favoriteIcon: {
    fontSize: 22,
    color: "#A69A85",
  },

  favoriteActive: {
    color: "#A85E52",
  },

  cafeAddress: {
    color: "#968A78",
    fontSize: 10,
    lineHeight: 16,
    marginTop: 6,
  },

  cardBottom: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 10,
  },

  distanceBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 2,
    backgroundColor: "#EAE5D9",
  },

  distanceIcon: {
    color: "#8D7047",
    fontSize: 12,
    marginRight: 5,
  },

  distanceText: {
    color: "#536C55",
    fontSize: 10,
    fontWeight: "900",
  },

  categoryText: {
    color: "#A18760",
    fontSize: 9,
    fontWeight: "800",
  },

  openingHours: {
    color: "#988B77",
    fontSize: 9,
    marginTop: 7,
  },

  // EMPTY STATE
  emptyContainer: {
    flex: 1,
    minHeight: 210,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 25,
  },

  emptyEmoji: {
    color: "#A68A5B",
    fontSize: 40,
    marginBottom: 14,
  },

  emptyTitle: {
    color: "#354A38",
    fontSize: 13,
    fontWeight: "800",
    letterSpacing: 1.2,
    textAlign: "center",
    fontFamily: "serif",
  },

  emptyDescription: {
    color: "#958873",
    fontSize: 11,
    lineHeight: 19,
    textAlign: "center",
    marginTop: 10,
  },

  retryButton: {
    backgroundColor: "#293F33",
    borderWidth: 1,
    borderColor: "#B69A68",
    paddingHorizontal: 24,
    paddingVertical: 11,
    borderRadius: 2,
    marginTop: 17,
  },

  retryText: {
    color: "#E8D5AC",
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 1,
  },

  // FOOTER
  footer: {
    alignItems: "center",
    paddingTop: 22,
    paddingBottom: 20,
  },

  footerLine: {
    color: "#C9B99E",
    fontSize: 10,
  },

  footerBrand: {
    color: "#7B705D",
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 1.7,
    marginTop: 10,
  },

  footerSource: {
    color: "#A99A80",
    fontSize: 8,
    letterSpacing: 1.2,
    marginTop: 6,
  },
});
