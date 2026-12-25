

import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View
} from "react-native";

export default function LoadingView() {

  return (
    <View style={styles.container}>

      <ActivityIndicator
        size="large"
        color="#8B5E3C"
      />

      <Text style={styles.text}>
        Đang tìm quán cà phê gần bạn...
      </Text>

    </View>
  );
}

const styles = StyleSheet.create({

  container: {
    alignItems: "center",
    padding: 25
  },

  text: {
    color: "#777",
    marginTop: 12,
    fontSize: 14
  }

});
