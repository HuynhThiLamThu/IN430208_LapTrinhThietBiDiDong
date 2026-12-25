
import { Cafe } from "../types/cafe";

import { calculateDistance } from "../utils/distance";

interface OverpassElement {
  type: string;
  id: number;

  lat?: number;
  lon?: number;

  center?: {
    lat: number;
    lon: number;
  };

  tags?: {
    name?: string;
    "addr:street"?: string;
    "addr:housenumber"?: string;
    "addr:city"?: string;
    "addr:suburb"?: string;
    opening_hours?: string;
  };
}

interface OverpassResponse {
  elements: OverpassElement[];
}

export async function getNearbyCafes(
  userLat: number,
  userLon: number,
  radius = 1500
): Promise<Cafe[]> {

  const query = `
    [out:json][timeout:25];
    (
      node["amenity"="cafe"]
      (around:${radius},${userLat},${userLon});

      way["amenity"="cafe"]
      (around:${radius},${userLat},${userLon});

      relation["amenity"="cafe"]
      (around:${radius},${userLat},${userLon});
    );
    out center tags;
  `;

  const response = await fetch(
    "https://overpass-api.de/api/interpreter",
    {
      method: "POST",

      headers: {
        "Content-Type":
          "application/x-www-form-urlencoded"
      },

      body: `data=${encodeURIComponent(query)}`
    }
  );

  if (!response.ok) {
    throw new Error(
      `Không thể tải dữ liệu. Mã lỗi: ${response.status}`
    );
  }

  const data: OverpassResponse = await response.json();

  // Chuyển đổi dữ liệu API thành danh sách Cafe
  const cafes: Cafe[] = [];

  for (const element of data.elements) {

    // Lấy tọa độ
    const latitude =
      element.lat ?? element.center?.lat;

    const longitude =
      element.lon ?? element.center?.lon;

    // Bỏ qua địa điểm không có tọa độ
    if (
      latitude === undefined ||
      longitude === undefined
    ) {
      continue;
    }

    // Tính khoảng cách
    const distance = calculateDistance(
      userLat,
      userLon,
      latitude,
      longitude
    );

    const tags = element.tags ?? {};

    // Ghép địa chỉ
    const addressParts = [
      tags["addr:housenumber"],
      tags["addr:street"],
      tags["addr:suburb"],
      tags["addr:city"]
    ].filter(
      (part): part is string => Boolean(part)
    );

    // Tạo đối tượng quán cà phê
    const cafe: Cafe = {
      id: `${element.type}-${element.id}`,

      name:
        tags.name || "Quán cà phê chưa có tên",

      address:
        addressParts.join(", ") ||
        "Chưa có thông tin địa chỉ",

      latitude: latitude,

      longitude: longitude,

      distance: distance,

      category: "Cà phê",

      ...(tags.opening_hours
        ? { openingHours: tags.opening_hours }
        : {})
    };

    cafes.push(cafe);
  }

  // Sắp xếp quán gần nhất lên đầu
  cafes.sort((a, b) => a.distance - b.distance);

  return cafes;
}
