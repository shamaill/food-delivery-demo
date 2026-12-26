-- Test data only. Fixed IDs keep the rows the same in every copy of the app.
-- ON CONFLICT makes this file safe to run again.

INSERT INTO restaurants (id, name, cuisine) VALUES
  (1, 'Karachi Biryani House', 'Biryani and rice'),
  (2, 'Lahore Grill', 'BBQ and karahi'),
  (3, 'Pizza Corner', 'Pizza and pasta')
ON CONFLICT (id) DO NOTHING;

INSERT INTO menu_items (id, restaurant_id, name, description, price) VALUES
  (1, 1, 'Family Biryani', 'Chicken biryani for three, with raita', 1000),
  (2, 1, 'Chicken Biryani', 'One plate with raita', 380),
  (3, 1, 'Beef Pulao', 'Rice cooked in beef stock', 450),
  (4, 1, 'Kheer', 'Rice pudding with almonds', 180),
  (5, 2, 'Chicken Karahi', 'Half karahi with tomatoes and green chilli', 1250),
  (6, 2, 'Seekh Kebab', 'Four beef kebabs with mint chutney', 640),
  (7, 2, 'Chicken Tikka', 'Leg piece grilled over coal', 420),
  (8, 2, 'Garlic Naan', 'Fresh from the tandoor', 90),
  (9, 3, 'Margherita Pizza', 'Tomato, mozzarella and basil', 950),
  (10, 3, 'Chicken Fajita Pizza', 'Chicken, onion and peppers', 1350),
  (11, 3, 'Creamy Pasta', 'Penne with chicken and mushrooms', 780),
  (12, 3, 'Garlic Bread', 'Four pieces with cheese', 320)
ON CONFLICT (id) DO NOTHING;

INSERT INTO coupons (id, code, percent_off) VALUES
  (1, 'SAVE10', 10)
ON CONFLICT (id) DO NOTHING;

-- Fixed IDs do not move the ID counters, so move them past the seed rows.
SELECT setval(pg_get_serial_sequence('restaurants', 'id'), (SELECT max(id) FROM restaurants));
SELECT setval(pg_get_serial_sequence('menu_items', 'id'), (SELECT max(id) FROM menu_items));
SELECT setval(pg_get_serial_sequence('coupons', 'id'), (SELECT max(id) FROM coupons));
