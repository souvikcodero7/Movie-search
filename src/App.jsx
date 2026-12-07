import { useEffect, useState } from "react";
import "./App.css";

// Replace with your free key from https://www.omdbapi.com/apikey.aspx
const API_KEY = "bb3f36d8";
const BASE_URL = "https://www.omdbapi.com/";
const RESULTS_PER_PAGE = 10;

export default function App() {
  const [query, setQuery] = useState("Batman");
  const [searchTerm, setSearchTerm] = useState("Batman");
  const [typeFilter, setTypeFilter] = useState("");
  const [page, setPage] = useState(1);

  const [movies, setMovies] = useState([]);
  const [totalResults, setTotalResults] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Active tab: "search" | "favorites"
  const [activeTab, setActiveTab] = useState("search");

  // Favorites persisted in localStorage
  const [favorites, setFavorites] = useState(() => {
    try {
      const saved = localStorage.getItem("cinevault_favorites");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Movie Details Modal state
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState("");

  useEffect(() => {
    localStorage.setItem("cinevault_favorites", JSON.stringify(favorites));
  }, [favorites]);

  // Fetch search results from OMDb API
  useEffect(() => {
    if (activeTab !== "search" || !searchTerm.trim()) return;

    if (API_KEY === "YOUR_OMDB_API_KEY") {
      setError(
        "Please add your free OMDb API key in src/App.jsx (line 5) to fetch movies."
      );
      return;
    }

    const fetchMovies = async () => {
      setLoading(true);
      setError("");
      try {
        const params = new URLSearchParams({
          apikey: API_KEY,
          s: searchTerm.trim(),
          page: String(page),
        });
        if (typeFilter) params.append("type", typeFilter);

        const res = await fetch(`${BASE_URL}?${params.toString()}`);
        if (!res.ok) throw new Error("Network error while contacting OMDb.");
        const data = await res.json();

        if (data.Response === "True") {
          setMovies(data.Search || []);
          setTotalResults(Number(data.totalResults) || 0);
        } else {
          setMovies([]);
          setTotalResults(0);
          setError(data.Error || "No movies found.");
        }
      } catch (err) {
        setMovies([]);
        setTotalResults(0);
        setError(err.message || "Failed to fetch movies.");
      } finally {
        setLoading(false);
      }
    };

    fetchMovies();
  }, [searchTerm, page, typeFilter, activeTab]);

  // Fetch full details + ratings for a single movie
  const openMovieDetails = async (imdbID) => {
    setSelectedMovie({ imdbID });
    setDetailsLoading(true);
    setDetailsError("");

    try {
      const res = await fetch(
        `${BASE_URL}?apikey=${API_KEY}&i=${imdbID}&plot=full`
      );
      if (!res.ok) throw new Error("Could not load movie details.");
      const data = await res.json();

      if (data.Response === "True") {
        setSelectedMovie(data);
      } else {
        setDetailsError(data.Error || "Movie details unavailable.");
      }
    } catch (err) {
      setDetailsError(err.message || "Error loading details.");
    } finally {
      setDetailsLoading(false);
    }
  };

  // Search form submit
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    setActiveTab("search");
    setPage(1);
    setSearchTerm(query.trim());
  };

  // Favorites helpers
  const isFavorite = (imdbID) =>
    favorites.some((fav) => fav.imdbID === imdbID);

  const toggleFavorite = (movie, e) => {
    if (e) e.stopPropagation();
    setFavorites((prev) => {
      const exists = prev.some((item) => item.imdbID === movie.imdbID);
      if (exists) {
        return prev.filter((item) => item.imdbID !== movie.imdbID);
      }
      return [
        {
          imdbID: movie.imdbID,
          Title: movie.Title,
          Year: movie.Year,
          Type: movie.Type,
          Poster: movie.Poster,
        },
        ...prev,
      ];
    });
  };

  const totalPages = Math.ceil(totalResults / RESULTS_PER_PAGE);
  const displayedMovies = activeTab === "favorites" ? favorites : movies;

  return (
    <div className="app">
      {/* Header */}
      <header className="navbar">
        <div className="nav-inner">
          <div
            className="brand"
            onClick={() => {
              setActiveTab("search");
              setPage(1);
            }}
          >
            <span className="brand-badge">🎬</span>
            <h1>
              Cine<span>Vault</span>
            </h1>
          </div>

          <nav className="nav-tabs">
            <button
              className={`tab-btn ${activeTab === "search" ? "active" : ""}`}
              onClick={() => setActiveTab("search")}
            >
              Explore
            </button>
            <button
              className={`tab-btn ${activeTab === "favorites" ? "active" : ""}`}
              onClick={() => setActiveTab("favorites")}
            >
              ♥ Favorites
              <span className="fav-count">{favorites.length}</span>
            </button>
          </nav>
        </div>
      </header>

      {/* Hero & Search Bar */}
      <section className="hero">
        <div className="hero-inner">
          <h2>Discover movies, ratings &amp; cast details.</h2>
          <p>
            Search thousands of titles powered by OMDb and curate your personal
            favorites list.
          </p>

          <form className="search-bar" onSubmit={handleSearchSubmit}>
            <input
              type="text"
              placeholder="Search movies, series, or episodes (e.g., Interstellar)..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <select
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setPage(1);
                setActiveTab("search");
              }}
            >
              <option value="">All Types</option>
              <option value="movie">Movies</option>
              <option value="series">Series</option>
              <option value="episode">Episodes</option>
            </select>
            <button type="submit" className="btn-search">
              Search
            </button>
          </form>
        </div>
      </section>

      {/* Main Content */}
      <main className="container">
        <div className="section-header">
          <h3>
            {activeTab === "favorites"
              ? `Your Favorites (${favorites.length})`
              : `Results for "${searchTerm}"`}
          </h3>
          {activeTab === "search" && totalResults > 0 && !loading && (
            <span className="result-count">
              {totalResults.toLocaleString()} titles found • Page {page} of{" "}
              {totalPages}
            </span>
          )}
        </div>

        {/* Error State */}
        {activeTab === "search" && error && (
          <div className="state-box error-box">
            <strong>Notice:</strong> {error}
          </div>
        )}

        {/* Loading Skeletons */}
        {activeTab === "search" && loading ? (
          <div className="movie-grid">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div key={idx} className="movie-card skeleton">
                <div className="skeleton-poster" />
                <div className="skeleton-text" />
                <div className="skeleton-text short" />
              </div>
            ))}
          </div>
        ) : displayedMovies.length === 0 ? (
          /* Empty State */
          <div className="state-box empty-box">
            <span className="empty-icon">
              {activeTab === "favorites" ? "💔" : "🎞️"}
            </span>
            <h4>
              {activeTab === "favorites"
                ? "No favorites saved yet"
                : "No movies to display"}
            </h4>
            <p>
              {activeTab === "favorites"
                ? "Click the heart icon on any movie card to save it here."
                : "Try searching for another title or changing the type filter."}
            </p>
            {activeTab === "favorites" && (
              <button
                className="btn-search"
                onClick={() => setActiveTab("search")}
              >
                Browse Movies
              </button>
            )}
          </div>
        ) : (
          /* Movie Cards Grid */
          <div className="movie-grid">
            {displayedMovies.map((movie) => {
              const fav = isFavorite(movie.imdbID);
              const hasPoster = movie.Poster && movie.Poster !== "N/A";

              return (
                <article
                  key={movie.imdbID}
                  className="movie-card"
                  onClick={() => openMovieDetails(movie.imdbID)}
                >
                  <div className="poster-wrap">
                    {hasPoster ? (
                      <img src={movie.Poster} alt={movie.Title} loading="lazy" />
                    ) : (
                      <div className="poster-fallback">
                        <span>🎬</span>
                        <small>No Poster</small>
                      </div>
                    )}

                    <span className="type-badge">{movie.Type}</span>

                    <button
                      className={`fav-btn ${fav ? "is-fav" : ""}`}
                      onClick={(e) => toggleFavorite(movie, e)}
                      title={fav ? "Remove from Favorites" : "Add to Favorites"}
                    >
                      {fav ? "♥" : "♡"}
                    </button>
                  </div>

                  <div className="card-info">
                    <h4 title={movie.Title}>{movie.Title}</h4>
                    <div className="card-meta">
                      <span>{movie.Year}</span>
                      <span className="details-link">View Details →</span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {activeTab === "search" && totalPages > 1 && !loading && !error && (
          <div className="pagination">
            <button
              className="page-btn"
              disabled={page === 1}
              onClick={() => {
                setPage((p) => Math.max(1, p - 1));
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            >
              ← Previous
            </button>

            <span className="page-indicator">
              Page <strong>{page}</strong> of <strong>{totalPages}</strong>
            </span>

            <button
              className="page-btn"
              disabled={page >= totalPages}
              onClick={() => {
                setPage((p) => Math.min(totalPages, p + 1));
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            >
              Next →
            </button>
          </div>
        )}
      </main>

      {/* Movie Details & Ratings Modal */}
      {selectedMovie && (
        <div
          className="modal-backdrop"
          onClick={() => setSelectedMovie(null)}
        >
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <button
              className="modal-close"
              onClick={() => setSelectedMovie(null)}
            >
              ✕
            </button>

            {detailsLoading ? (
              <div className="modal-loading">Loading movie details...</div>
            ) : detailsError ? (
              <div className="modal-loading error-text">{detailsError}</div>
            ) : (
              <div className="details-layout">
                <div className="details-poster">
                  {selectedMovie.Poster && selectedMovie.Poster !== "N/A" ? (
                    <img
                      src={selectedMovie.Poster}
                      alt={selectedMovie.Title}
                    />
                  ) : (
                    <div className="poster-fallback large">
                      <span>🎬</span>
                      <small>No Poster</small>
                    </div>
                  )}

                  <button
                    className={`btn-fav-full ${
                      isFavorite(selectedMovie.imdbID) ? "active" : ""
                    }`}
                    onClick={() => toggleFavorite(selectedMovie)}
                  >
                    {isFavorite(selectedMovie.imdbID)
                      ? "♥ Remove from Favorites"
                      : "♡ Add to Favorites"}
                  </button>
                </div>

                <div className="details-content">
                  <div className="details-tags">
                    <span>{selectedMovie.Year}</span>
                    {selectedMovie.Rated !== "N/A" && (
                      <span>{selectedMovie.Rated}</span>
                    )}
                    {selectedMovie.Runtime !== "N/A" && (
                      <span>{selectedMovie.Runtime}</span>
                    )}
                  </div>

                  <h2>{selectedMovie.Title}</h2>
                  <p className="genre-line">{selectedMovie.Genre}</p>

                  {/* Ratings Section */}
                  <div className="ratings-grid">
                    {selectedMovie.imdbRating &&
                      selectedMovie.imdbRating !== "N/A" && (
                        <div className="rating-pill imdb">
                          <span className="rating-source">IMDb</span>
                          <strong>⭐ {selectedMovie.imdbRating} / 10</strong>
                        </div>
                      )}
                    {selectedMovie.Ratings?.filter(
                      (r) => r.Source !== "Internet Movie Database"
                    ).map((rating) => (
                      <div key={rating.Source} className="rating-pill">
                        <span className="rating-source">{rating.Source}</span>
                        <strong>{rating.Value}</strong>
                      </div>
                    ))}
                  </div>

                  <p className="plot-text">{selectedMovie.Plot}</p>

                  <div className="credits-grid">
                    <div>
                      <span className="credit-label">Director</span>
                      <p>{selectedMovie.Director}</p>
                    </div>
                    <div>
                      <span className="credit-label">Cast</span>
                      <p>{selectedMovie.Actors}</p>
                    </div>
                    <div>
                      <span className="credit-label">Language</span>
                      <p>{selectedMovie.Language}</p>
                    </div>
                    {selectedMovie.Awards && selectedMovie.Awards !== "N/A" && (
                      <div>
                        <span className="credit-label">Awards</span>
                        <p>{selectedMovie.Awards}</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}