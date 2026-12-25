
export interface Cafe {
  id: string;
  name: string;
  address: string;
  category: string;
  rating: number;
  price: string;
  description: string;
}

export const cafes: Cafe[] = [
  {
    id: "1",
    name: "Highlands Coffee",
    address: "Cao Lãnh, Đồng Tháp",
    category: "Cà phê",
    rating: 4.5,
    price: "30.000đ - 60.000đ",
    description: "Không gian cà phê hiện đại."
  },
  {
    id: "2",
    name: "The Coffee House",
    address: "Cao Lãnh, Đồng Tháp",
    category: "Cà phê",
    rating: 4.7,
    price: "35.000đ - 65.000đ",
    description: "Không gian phù hợp học tập và làm việc."
  },
  {
    id: "3",
    name: "Cafe Sân Vườn",
    address: "Cao Lãnh, Đồng Tháp",
    category: "Sân vườn",
    rating: 4.3,
    price: "20.000đ - 45.000đ",
    description: "Không gian thoáng mát, gần gũi thiên nhiên."
  },
  {
    id: "4",
    name: "Coffee Garden",
    address: "Cao Lãnh, Đồng Tháp",
    category: "Sân vườn",
    rating: 4.6,
    price: "25.000đ - 50.000đ",
    description: "Quán cà phê có không gian xanh."
  }
];
