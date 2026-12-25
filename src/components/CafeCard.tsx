

import {
  StyleSheet,
  Text,
  View
} from "react-native";

import { Cafe } from "../types/cafe";

interface Props {
  cafe: Cafe;
}

export default function CafeCard({ cafe }: Props) {

  return (
    <View style={styles.card}>

      <View style={styles.image}>
        <Text style={styles.icon}>☕</Text>
      </View>

      <View style={styles.content}>

        <Text style={styles.name}>
          {cafe.name}
        </Text>

        <Text style={styles.address}>
          📍 {cafe.address}
        </Text>

        <Text style={styles.distance}>
          📏 Cách bạn {
            cafe.distance < 1
              ? `${Math.round(cafe.distance * 1000)} m`
              : `${cafe.distance.toFixed(2)} km`
          }
        </Text>

        {cafe.openingHours && (
          <Text style={styles.hours}>
            🕒 {cafe.openingHours}
          </Text>
        )}

        <Text style={styles.category}>
          {cafe.category}
        </Text>

      </View>

    </View>
  );
}

const styles = StyleSheet.create({

  card: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    padding: 12,
    borderRadius: 15,
    marginBottom: 14,
    elevation: 3
  },

  image: {
    width: 85,
    height: 100,
    backgroundColor: "#EAD8C5",
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center"
  },

  icon: {
    fontSize: 38
  },

  content: {
    flex: 1,
    marginLeft: 12,
    justifyContent: "center"
  },

  name: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#513321"
  },

  address: {
    fontSize: 12,
    color: "#777",
    marginTop: 7
  },

  distance: {
    fontSize: 13,
    fontWeight: "bold",
    color: "#B17843",
    marginTop: 7
  },

  hours: {
    fontSize: 11,
    color: "#777",
    marginTop: 5
  },

  category: {
    fontSize: 11,
    color: "#A16C45",
    marginTop: 5
  }

});
