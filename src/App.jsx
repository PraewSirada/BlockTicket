
import { useEffect, useMemo, useState } from "react";
import { BrowserProvider, Contract, formatEther } from "ethers";
import { CONTRACT_ADDRESS, CONTRACT_ABI } from "./contract";
import {
  Ticket, Wallet, Search, CalendarDays, MapPin,
  ArrowUpRight, ArrowRight, X, Menu, Sparkles,
  ShieldCheck, Zap, CheckCircle2, Clock3,
  Music2, ExternalLink
} from "lucide-react";
import "./App.css";

// ข้อมูลตัวอย่างสำหรับออกแบบเว็บไซต์
// ต่อไปสามารถเปลี่ยนเป็นข้อมูลจาก Smart Contract
const events = [
  {
    id: 1,
    title: "NEON NIGHTS FESTIVAL",
    category: "Music",
    date: "DEC 12, 2026",
    location: "Bangkok, Thailand",
    price: "0.001",
    available: 120,
    image:
      "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?auto=format&fit=crop&w=1200&q=85",
    featured: true,
  },
  {
    id: 2,
    title: "ELECTRIC DREAMS",
    category: "Music",
    date: "DEC 18, 2026",
    location: "Bangkok, Thailand",
    price: "0.002",
    available: 80,
    image:
      "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=1200&q=85",
  },
  {
    id: 3,
    title: "AFTER DARK ART SHOW",
    category: "Art",
    date: "DEC 22, 2026",
    location: "Bangkok, Thailand",
    price: "0.0015",
    available: 65,
    image:
      "https://images.unsplash.com/photo-1577083552431-6e5fd01aa342?auto=format&fit=crop&w=1200&q=85",
  },
  {
    id: 4,
    title: "WEB3 FUTURE SUMMIT",
    category: "Technology",
    date: "JAN 09, 2027",
    location: "Bangkok, Thailand",
    price: "0.001",
    available: 200,
    image:
      "https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=85",
  },
  {
    id: 5,
    title: "MIDNIGHT FREQUENCY",
    category: "Music",
    date: "JAN 16, 2027",
    location: "Bangkok, Thailand",
    price: "0.0025",
    available: 45,
    image:
      "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1200&q=85",
  },
  {
    id: 6,
    title: "CREATIVE UNIVERSE",
    category: "Art",
    date: "JAN 23, 2027",
    location: "Bangkok, Thailand",
    price: "0.001",
    available: 150,
    image:
      "https://images.unsplash.com/photo-1531058020387-3be344556be6?auto=format&fit=crop&w=1200&q=85",
  },
];

const categories = ["All Events", "Music", "Art", "Technology"];

function App() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All Events");
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [activePage, setActivePage] = useState("events");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

const [blockchainEvents, setBlockchainEvents] = useState([]);
const [eventsLoading, setEventsLoading] = useState(false);

async function loadBlockchainEvents() {
  if (!window.ethereum) {
    alert("กรุณาเปิดเว็บไซต์ด้วยเบราว์เซอร์ที่มี MetaMask");
    return;
  }

  setEventsLoading(true);

  try {
    const provider = new BrowserProvider(window.ethereum);
    const network = await provider.getNetwork();

    if (network.chainId !== 11155111n) {
      alert("กรุณาเปลี่ยนเครือข่ายเป็น Sepolia");
      return;
    }

    const contract = new Contract(
      CONTRACT_ADDRESS,
      CONTRACT_ABI,
      provider
    );

    const count = await contract.eventCount();
    const result = [];

    for (let id = 1n; id <= count; id++) {
      const event = await contract.events(id);

     
result.push({
  id: Number(id),
  title: event.name,
  price: formatEther(event.price),
  available: Number(event.totalTickets - event.soldTickets),
  totalTickets: Number(event.totalTickets),
  soldTickets: Number(event.soldTickets),

  // ข้อมูลประกอบการแสดงผล ไม่ได้มาจาก Blockchain
  category: "Music",
  date: "DEC 12, 2026",
  location: "Bangkok, Thailand",
  
image:
  "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?auto=format&fit=crop&w=1200&q=85",

  featured: true,
});

    }

    setBlockchainEvents(result);
    console.log("Blockchain Events:", result);
  } catch (error) {
    console.error("Load events error:", error);
    alert("ไม่สามารถโหลดข้อมูลอีเวนต์จาก Blockchain ได้");
  } finally {
    setEventsLoading(false);
  }
}


  // จะเชื่อม MetaMask จริงในขั้นตอน Blockchain
  const [walletAddress, setWalletAddress] = useState(null);
  const [myTickets, setMyTickets] = useState([]);
const [ticketsLoading, setTicketsLoading] = useState(false);

const [verifyTicketId, setVerifyTicketId] = useState("");
const [verifyResult, setVerifyResult] = useState(null);
const [verifyLoading, setVerifyLoading] = useState(false);

  const filteredEvents = useMemo(() => {
    return blockchainEvents.filter((event) => {
      
const matchesCategory =
  category === "All Events" || event.category === category;

const matchesSearch =
  `${event.title} ${event.location ?? ""} ${event.category ?? ""}`
    .toLowerCase()
    .includes(search.toLowerCase());


      return matchesCategory && matchesSearch;
    });
  }, [search, category, blockchainEvents]);
useEffect(() => {
  loadBlockchainEvents();
}, []);
  const shortAddress = walletAddress
    ? `${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)}`
    : null;

    useEffect(() => {
  if (activePage === "tickets" && walletAddress) {
    loadMyTickets();
  }
}, [activePage, walletAddress]);

  function navigate(page) {
    setActivePage(page);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  
async function connectWallet() {
  if (!window.ethereum) {
    alert("กรุณาติดตั้ง MetaMask ก่อนใช้งาน");
    return;
  }

  try {
    const provider = new BrowserProvider(window.ethereum);

    const accounts = await provider.send(
      "eth_requestAccounts",
      []
    );

    if (!accounts.length) {
      alert("ไม่พบบัญชี Wallet");
      return;
    }

    const network = await provider.getNetwork();

    if (network.chainId !== 11155111n) {
      alert("กรุณาเปลี่ยน MetaMask เป็น Sepolia Testnet");
      return;
    }

    setWalletAddress(accounts[0]);
  } catch (error) {
    console.error("MetaMask connection error:", error);
    alert("ไม่สามารถเชื่อมต่อ MetaMask ได้: " + error.message);
  }
}


  
async function buyTicket(event) {
  if (!window.ethereum) {
    alert("กรุณาติดตั้ง MetaMask ก่อนซื้อบัตร");
    return;
  }

  try {
    const provider = new BrowserProvider(window.ethereum);
    await provider.send("eth_requestAccounts", []);

    const network = await provider.getNetwork();

    if (network.chainId !== 11155111n) {
      alert("กรุณาเปลี่ยน MetaMask เป็น Sepolia Testnet");
      return;
    }

    const signer = await provider.getSigner();

    const contract = new Contract(
      CONTRACT_ADDRESS,
      CONTRACT_ABI,
      signer
    );

    const onchainEvent = await contract.events(event.id);

    const price = onchainEvent.price;

    if (onchainEvent.soldTickets >= onchainEvent.totalTickets) {
      alert("บัตรสำหรับอีเวนต์นี้จำหน่ายหมดแล้ว");
      return;
    }

    const confirmed = window.confirm(
      `ยืนยันการซื้อบัตร ${event.title}\n` +
      `ราคา ${event.price} SepoliaETH\n` +
      `ระบบจะเปิด MetaMask เพื่อยืนยันธุรกรรม`
    );

    if (!confirmed) return;

    const tx = await contract.buyTicket(event.id, {
      value: price,
    });

    alert("ส่งธุรกรรมแล้ว กรุณารอการยืนยันบน Sepolia");

    await tx.wait();

    alert("ซื้อบัตรสำเร็จแล้ว!");
    setSelectedEvent(null);
    await loadBlockchainEvents();

  } catch (error) {
    console.error("Buy Ticket Error:", error);

    if (error.code === "ACTION_REJECTED" || error.code === 4001) {
      alert("ยกเลิกการซื้อบัตรแล้ว");
    } else {
      alert("ซื้อบัตรไม่สำเร็จ: " + (error.shortMessage || error.message));
    }
  }
}

async function loadMyTickets() {
  if (!window.ethereum || !walletAddress) {
    setMyTickets([]);
    return;
  }

  setTicketsLoading(true);

  try {
    const provider = new BrowserProvider(window.ethereum);
    const network = await provider.getNetwork();

    if (network.chainId !== 11155111n) {
      throw new Error("กรุณาเปลี่ยนเป็น Sepolia Testnet");
    }

    const contract = new Contract(
      CONTRACT_ADDRESS,
      CONTRACT_ABI,
      provider
    );

    const count = await contract.ticketCount();
    const results = [];

    for (let id = 1n; id <= count; id++) {
      const ticket = await contract.tickets(id);

      if (ticket.buyer.toLowerCase() === walletAddress.toLowerCase()) {
        const eventInfo = await contract.events(ticket.eventId);

        results.push({
          id: Number(id),
          eventId: Number(ticket.eventId),
          eventName: eventInfo.name,
          price: formatEther(eventInfo.price),
          used: ticket.used,
        });
      }
    }

    setMyTickets(results);
  } catch (error) {
    console.error("Load My Tickets Error:", error);
    setMyTickets([]);
  } finally {
    setTicketsLoading(false);
  }
}
async function handleVerifyTicket() {
  setVerifyResult(null);

  const id = verifyTicketId.trim();

  if (!/^[1-9]\d*$/.test(id)) {
    alert("กรุณากรอก Ticket ID เป็นตัวเลขที่มากกว่า 0");
    return;
  }

  setVerifyLoading(true);

  try {
    if (!window.ethereum) {
      throw new Error("กรุณาติดตั้ง MetaMask");
    }

    const provider = new BrowserProvider(window.ethereum);
    const network = await provider.getNetwork();

    if (network.chainId !== 11155111n) {
      throw new Error("กรุณาเปลี่ยนเครือข่ายเป็น Sepolia Testnet");
    }

    const contract = new Contract(
      CONTRACT_ADDRESS,
      CONTRACT_ABI,
      provider
    );

    const ticket = await contract.tickets(BigInt(id));

    if (ticket.buyer === "0x0000000000000000000000000000000000000000") {
      setVerifyResult({ found: false });
      return;
    }

    const eventInfo = await contract.events(ticket.eventId);

    setVerifyResult({
      found: true,
      id,
      eventName: eventInfo.name,
      buyer: ticket.buyer,
      used: ticket.used
    });

  } catch (error) {
    console.error("Verify Ticket Error:", error);
    alert("ตรวจสอบบัตรไม่สำเร็จ: " + (error.shortMessage || error.message));
  } finally {
    setVerifyLoading(false);
  }
}

  return (
    <div className="app">
      <div className="announcement">
        <Sparkles size={14} />
        THE FUTURE OF EVENT TICKETING IS ONCHAIN
        <Sparkles size={14} />
      </div>

      <header className="navbar">
        <button
          className="brand"
          onClick={() => navigate("events")}
          aria-label="BlockTicket Home"
        >
          <span className="brand-icon">
            <Ticket size={23} />
          </span>
          BLOCK<span>TICKET</span>
          <span className="brand-dot">.</span>
        </button>

        <nav className={mobileMenuOpen ? "nav-links open" : "nav-links"}>
          <button
            className={activePage === "events" ? "active" : ""}
            onClick={() => navigate("events")}
          >
            Explore Events
          </button>
          <button
            className={activePage === "tickets" ? "active" : ""}
            onClick={() => navigate("tickets")}
          >
            My Tickets
          </button>
          <button
            className={activePage === "verify" ? "active" : ""}
            onClick={() => navigate("verify")}
          >
            Verify Ticket
          </button>
        </nav>

        <div className="nav-actions">
          <button className="wallet-btn" onClick={connectWallet}>
            <Wallet size={17} />
            {shortAddress || "Connect Wallet"}
          </button>
          <button
            className="mobile-toggle"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X /> : <Menu />}
          </button>
        </div>
      </header>

      {activePage === "events" && (
        <>
          <section className="hero">
            <div className="hero-image" />
            <div className="hero-overlay" />

            <div className="hero-content container">
              <div className="eyebrow">
                <span className="live-dot" />
                NEXT GENERATION EVENT EXPERIENCE
              </div>

              <h1>
                LIVE THE <br />
                <span>UNFORGETTABLE.</span>
              </h1>

              <p>
                Discover extraordinary experiences. Own your tickets
                on the blockchain. Your next unforgettable moment
                starts here.
              </p>

              <div className="hero-actions">
                <a href="#events" className="primary-btn">
                  Explore Events <ArrowUpRight size={19} />
                </a>
                <div className="hero-trust">
                  <ShieldCheck size={20} />
                  SECURED BY BLOCKCHAIN
                </div>
              </div>

              <div className="hero-stats">
                <div>
                  <strong>100%</strong>
                  <span>ONCHAIN OWNERSHIP</span>
                </div>
                <div>
                  <strong>WEB3</strong>
                  <span>POWERED TICKETING</span>
                </div>
                <div>
                  <strong>24/7</strong>
                  <span>TICKET VERIFICATION</span>
                </div>
              </div>
            </div>

            <div className="hero-side-label">EXPERIENCE BEYOND LIMITS — 2026</div>
          </section>

          <section className="events-section container" id="events">
            <div className="section-topline">
              <span className="section-label">
                <span className="purple-line" /> DISCOVER WHAT'S NEXT
              </span>
              <span className="event-count">
                {filteredEvents.length} EVENTS FOUND
              </span>
            </div>

            <div className="section-heading">
              <div>
                <h2>UPCOMING <span>EVENTS</span></h2>
                <p>Find your next moment worth remembering.</p>
              </div>
              <div className="search-box">
                <Search size={19} />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search events..."
                  aria-label="Search events"
                />
              </div>
            </div>

            <div className="filters">
              {categories.map((item) => (
                <button
                  key={item}
                  className={category === item ? "filter active" : "filter"}
                  onClick={() => setCategory(item)}
                >
                  {item}
                </button>
              ))}
            </div>

            <div className="event-grid">
              {filteredEvents.map((event) => (
                <article className="event-card" key={event.id}>
                  <div className="event-image-wrap">
                    <img src={event.image} alt={event.title} />
                    <span className="category-badge">{event.category}</span>
                    {event.featured && (
                      <span className="featured-badge">
                        <Zap size={13} fill="currentColor" />
                        FEATURED
                      </span>
                    )}
                  </div>

                  <div className="event-info">
                    <div className="event-meta">
                      <span><CalendarDays size={15} /> {event.date}</span>
                      <span><MapPin size={15} /> {event.location}</span>
                    </div>

                    <h3>{event.title}</h3>

                    <div className="event-bottom">
                      <div className="price">
                        <small>STARTING FROM</small>
                        <strong>{event.price} <span>ETH</span></strong>
                      </div>
                      <button
                        className="card-arrow"
                        onClick={() => setSelectedEvent(event)}
                        aria-label={`View ${event.title}`}
                      >
                        <ArrowUpRight size={23} />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {filteredEvents.length === 0 && (
              <div className="empty-state">
                <Search size={35} />
                <h3>No events found</h3>
                <p>Try another search or category.</p>
                <button
                  onClick={() => {
                    setSearch("");
                    setCategory("All Events");
                  }}
                >
                  Clear filters
                </button>
              </div>
            )}
          </section>

          <section className="feature-section">
            <div className="container">
              <div className="feature-intro">
                <span className="section-label">WHY BLOCKTICKET?</span>
                <h2>NOT JUST A TICKET.<br /><span>IT'S YOURS.</span></h2>
              </div>
              <div className="feature-grid">
                <div className="feature-card">
                  <ShieldCheck />
                  <h3>Secure Ownership</h3>
                  <p>Verify ticket ownership through a smart contract.</p>
                </div>
                <div className="feature-card">
                  <Zap />
                  <h3>Onchain Transactions</h3>
                  <p>Record ticket purchases on Ethereum testnet.</p>
                </div>
                <div className="feature-card">
                  <CheckCircle2 />
                  <h3>Ticket Verification</h3>
                  <p>Check ticket validity and prevent duplicate check-ins.</p>
                </div>
              </div>
            </div>
          </section>
        </>
      )}

      {activePage === "tickets" && (
        <section className="inner-page container">
          <span className="section-label">YOUR DIGITAL COLLECTION</span>
          <h1>MY <span>TICKETS</span></h1>
          {!walletAddress ? (
  <div className="placeholder-card">
    <Ticket size={48} />
    <h2>Please connect your wallet</h2>
    <p>Connect MetaMask to view your tickets.</p>
    <button className="primary-btn" onClick={connectWallet}>
      Connect Wallet
    </button>
  </div>
) : ticketsLoading ? (
  <div className="placeholder-card">
    <h2>Loading your tickets...</h2>
    <p>Reading ticket information from Sepolia Blockchain.</p>
  </div>
) : myTickets.length === 0 ? (
  <div className="placeholder-card">
    <Ticket size={48} />
    <h2>No tickets found</h2>
    <p>You haven't purchased any tickets yet.</p>
    <button
      className="primary-btn"
      onClick={() => navigate("events")}
    >
      Explore Events <ArrowRight size={18} />
    </button>
  </div>
) : (
  <div className="my-tickets-list">
    {myTickets.map((ticket) => (
      <div className="placeholder-card" key={ticket.id}>
        <Ticket size={40} />

        <h2>{ticket.eventName}</h2>

        <p>Ticket ID: #{ticket.id}</p>
        <p>Event ID: #{ticket.eventId}</p>
        <p>Price: {ticket.price} SepoliaETH</p>

        <p>
          Status: {ticket.used ? "Used" : "Valid"}
        </p>
      </div>
    ))}
  </div>
)}
        </section>
      )}

      {activePage === "verify" && (
        <section className="inner-page container">
          <span className="section-label">BLOCKCHAIN VERIFICATION</span>
          <h1>VERIFY <span>TICKET</span></h1>
          <div className="placeholder-card">
            <ShieldCheck size={48} />
            <h2>Verify ticket authenticity.</h2>
            <p>
              Ticket ID verification will be connected
              to the Solidity smart contract.
            </p>
            <div className="verify-preview">
  <input
    type="text"
    inputMode="numeric"
    placeholder="Enter Ticket ID"
    value={verifyTicketId}
    onChange={(e) => setVerifyTicketId(e.target.value)}
  />

  <button
    onClick={handleVerifyTicket}
    disabled={verifyLoading}
  >
    {verifyLoading ? "Verifying..." : "Verify"}
  </button>
</div>

{verifyResult && (
  <div className="verify-result">
    {!verifyResult.found ? (
      <h3>❌ Ticket Not Found</h3>
    ) : (
      <>
        <h3>
          {verifyResult.used
            ? "⚠️ Ticket Already Used"
            : "✅ Valid Ticket"}
        </h3>

        <p>Ticket ID: #{verifyResult.id}</p>
        <p>Event: {verifyResult.eventName}</p>
        <p>Owner: {verifyResult.buyer}</p>
        <p>
          Status: {verifyResult.used ? "Used" : "Valid"}
        </p>
      </>
    )}
  </div>
)}
            
          </div>
        </section>
      )}

      <footer className="footer">
        <div className="container footer-inner">
          <div className="footer-brand">
            <Ticket size={25} />
            BLOCK<span>TICKET.</span>
          </div>
          <p>EXPERIENCE THE FUTURE. OWN THE MOMENT.</p>
          <div className="footer-bottom">
            <span>© 2026 BLOCKTICKET. STUDENT DAPP PROJECT.</span>
            <span>
              BUILT ON ETHEREUM <ExternalLink size={13} />
            </span>
          </div>
        </div>
      </footer>

      {selectedEvent && (
        <div
          className="modal-backdrop"
          onClick={() => setSelectedEvent(null)}
        >
          <div
            className="event-modal"
            role="dialog"
            aria-modal="true"
            aria-label={selectedEvent.title}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="modal-close"
              onClick={() => setSelectedEvent(null)}
              aria-label="Close"
            >
              <X />
            </button>

            <img
              className="modal-image"
              src={selectedEvent.image}
              alt={selectedEvent.title}
            />

            <div className="modal-body">
              <span className="section-label">
                {selectedEvent.category.toUpperCase()} EVENT
              </span>
              <h2>{selectedEvent.title}</h2>
              <p><CalendarDays size={17} /> {selectedEvent.date}</p>
              <p><MapPin size={17} /> {selectedEvent.location}</p>

              <div className="modal-price">
                <span>PRICE PER TICKET</span>
                <strong>{selectedEvent.price} ETH</strong>
              </div>

              <button
                className="primary-btn modal-buy"
                onClick={() => buyTicket(selectedEvent)}
              >
                Buy Ticket <ArrowUpRight size={19} />
              </button>
              <small className="demo-note">
                Demo UI — blockchain payment not connected yet.
              </small>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
