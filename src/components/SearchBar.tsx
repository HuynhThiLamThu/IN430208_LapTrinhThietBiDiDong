

import {
  StyleSheet,
  TextInput
} from "react-native";

interface Props {
  value: string;
  onChangeText: (text: string) => void;
}

export default function SearchBar({
  value,
  onChangeText
}: Props) {

  return (
    <TextInput
      style={styles.input}
      placeholder="Tìm tên quán cà phê..."
      placeholderTextColor="#999"
      value={value}
      onChangeText={onChangeText}
    />
  );
}

const styles = StyleSheet.create({

  input: {
    height: 48,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    paddingHorizontal: 15,
    borderWidth: 1,
    borderColor: "#E5D8CA",
    marginBottom: 18,
    fontSize: 14
  }

});
