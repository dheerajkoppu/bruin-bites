
import { useState, useEffect } from "react";
import { Link, useParams } from "react-router";
import TopDishes from "../components/TopDishes.jsx";
import AddDish from "../components/AddDish.jsx";
import { useAuth } from "../context/useAuth.js";

function Hall() {
  const { hallName } = useParams();
  // Keying by hall resets the search and filter when you switch halls.
  return <HallMenu key={hallName} hallName={hallName} />;
}

function HallMenu({ hallName }) {
  const user = useAuth()?.user;
  const [dishes, setDishes] = useState([]);
  const [error, setError] = useState("");
  const [selectedDiet, setSelectedDiet] = useState("all");
  const [searchText, setSearchText] = useState("");

  useEffect(() => {
    fetch("/api/halls/" + encodeURIComponent(hallName) + "/dishes")
      .then((response) => {
        if (!response.ok) throw new Error("Could not load this menu.");
        return response.json();
      })
      .then((data) => setDishes(data))
      .catch(() => setError("Could not load this menu. Try refreshing the page."));
  }, [hallName]);

  const normalizedSearch = searchText.trim().toLowerCase();
  const visibleDishes = dishes.filter(
    (dish) =>
      dish.name.toLowerCase().includes(normalizedSearch) &&
      (selectedDiet === "all" || dish[selectedDiet]),
  );

  return (
    <div>
      <h1>{hallName}</h1>

      <TopDishes hallName={hallName} />

      <div className="filter-bar">
        <input
          type="search"
          className="filter-search"
          aria-label="Search this menu"
          placeholder={"Search " + hallName + "'s menu"}
          value={searchText}
          onChange={(event) => setSearchText(event.target.value)}
        />
        <label htmlFor="diet" className="visually-hidden">Filter by diet:</label>
        <select
          id="diet"
          value={selectedDiet}
          onChange={(event) => setSelectedDiet(event.target.value)}
        >
          <option value="all">All dishes</option>
          <option value="vegetarian">Vegetarian</option>
          <option value="vegan">Vegan</option>
          <option value="glutenFree">Gluten Free</option>
        </select>
      </div>

      <h2>Dishes</h2>

      {user && (
        <AddDish hallName={hallName} onAdded={(dish) => setDishes((current) => [...current, dish])} />
      )}

      {error && <p className="form-error" role="alert">{error}</p>}

      {!error && visibleDishes.length === 0 && (
        <p className="empty-state">No dishes match your search or filter.</p>
      )}

      <div className="card-grid">
        {visibleDishes.map((dish) => (
          <div key={dish._id} className="dish-card">
            <h3>
              <Link to={"/dishes/" + dish._id}>
                {dish.name}
              </Link>
            </h3>

            <div className="tags">
              {dish.vegetarian && <span className="tag">Vegetarian</span>}
              {dish.vegan && <span className="tag">Vegan</span>}
              {dish.glutenFree && <span className="tag">Gluten Free</span>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default Hall;
