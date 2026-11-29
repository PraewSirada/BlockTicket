import { useEffect, useRef, useState } from "react";
import {
  BrowserProvider, Contract, JsonRpcProvider, MaxUint256, ZeroAddress, formatEther,
} from "ethers";
import { CONTRACT_ADDRESS, CONTRACT_ABI, SEPOLIA_CHAIN_ID, SEPOLIA_RPC_URL } from "./contract";
import {
  Ticket, Wallet, Search, ArrowUpRight, ArrowRight, X, Menu, Sparkles,
  ShieldCheck, Zap, CheckCircle2, ExternalLink,
} from "lucide-react";
import "./App.css";

const readProvider = new JsonRpcProvider(SEPOLIA_RPC_URL, SEPOLIA_CHAIN_ID);
const readContract = new Contract(CONTRACT_ADDRESS, CONTRACT_ABI, readProvider);

async function readEvents() {
  const count = await readContract.eventCount();
  const events = [];
  for (let id = 1n; id <= count; id++) {
    const event = await readContract.events(id);
    events.push({
      id: id.toString(),
      title: event.name,
      price: formatEther(event.price),
      available: event.totalTickets - event.soldTickets,
    });
  }
  return events;
}

async function readWalletTickets(address) {
  const count = await readContract.ticketCount();
  const tickets = [];
  const eventNames = new Map();
  for (let id = 1n; id <= count; id++) {
    const ticket = await readContract.tickets(id);
    if (ticket.buyer.toLowerCase() !== address.toLowerCase()) continue;
    if (!eventNames.has(ticket.eventId)) {
      const event = await readContract.events(ticket.eventId);
      eventNames.set(ticket.eventId, event.name);
    }
    tickets.push({
      id: id.toString(),
      eventId: ticket.eventId.toString(),
      eventName: eventNames.get(ticket.eventId),
      used: ticket.used,
    });
  }
  return tickets;
}

function App() {
  const [search, setSearch] = useState("");
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [activePage, setActivePage] = useState("events");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [events, setEvents] = useState([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [eventsError, setEventsError] = useState("");
  const [eventsVersion, setEventsVersion] = useState(0);
  const [walletAddress, setWalletAddress] = useState("");
  const [walletMessage, setWalletMessage] = useState("");
  const [connecting, setConnecting] = useState(false);
  const [myTickets, setMyTickets] = useState([]);
  const [ticketsLoading, setTicketsLoading] = useState(true);
  const [ticketsError, setTicketsError] = useState("");
  const [ticketsVersion, setTicketsVersion] = useState(0);
  const [verifyTicketId, setVerifyTicketId] = useState("");
  const [verifyResult, setVerifyResult] = useState(null);
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [buying, setBuying] = useState(false);
  const purchaseInProgress = useRef(false);
  const [purchaseMessage, setPurchaseMessage] = useState("");
  const [transactionHash, setTransactionHash] = useState("");
  const modal = useRef(null);

  const filteredEvents = events.filter((event) =>
    event.title.toLowerCase().includes(search.trim().toLowerCase())
  );
  const shortAddress = walletAddress && `${walletAddress.slice(0, 6)}…${walletAddress.slice(-4)}`;

  useEffect(() => {
    let current = true;
    readEvents().then((result) => {
      if (current) setEvents(result);
    }).catch((error) => {
      console.error(error);
      if (current) setEventsError("The Sepolia contract could not be read. Check your connection and try again.");
    }).finally(() => {
      if (current) setEventsLoading(false);
    });
    return () => { current = false; };
  }, [eventsVersion]);

  useEffect(() => {
    const wallet = window.ethereum;
    if (!wallet) return;
    let current = true;
    function updateAccounts(accounts) {
      if (!current) return;
      setWalletAddress(accounts[0] || "");
      setTicketsError("");
      setMyTickets([]);
      setTicketsLoading(true);
      setTicketsVersion((version) => version + 1);
    }
    function handleChainChange(chainId) {
      setWalletMessage(Number(chainId) === SEPOLIA_CHAIN_ID ? "" : "Select Sepolia in MetaMask before buying.");
    }
    wallet.request({ method: "eth_accounts" }).then(updateAccounts).catch(console.error);
    wallet.on?.("accountsChanged", updateAccounts);
    wallet.on?.("chainChanged", handleChainChange);
    return () => {
      current = false;
      wallet.removeListener?.("accountsChanged", updateAccounts);
      wallet.removeListener?.("chainChanged", handleChainChange);
    };
  }, []);

  useEffect(() => {
    if (activePage !== "tickets" || !walletAddress) return;
    let current = true;
    readWalletTickets(walletAddress).then((result) => {
      if (current) setMyTickets(result);
    }).catch((error) => {
      console.error(error);
      if (current) setTicketsError("Unable to load your tickets from Sepolia.");
    }).finally(() => {
      if (current) setTicketsLoading(false);
    });
    return () => { current = false; };
  }, [activePage, walletAddress, ticketsVersion]);

  useEffect(() => {
    if (selectedEvent) modal.current?.showModal();
  }, [selectedEvent]);

  function refreshEvents() {
    setEventsLoading(true);
    setEventsError("");
    setEventsVersion((version) => version + 1);
  }

  function refreshTickets() {
    setTicketsLoading(true);
    setTicketsError("");
    setTicketsVersion((version) => version + 1);
  }

  function navigate(page) {
    if (page === "tickets" && page !== activePage) refreshTickets();
    setActivePage(page);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function connectWallet() {
    if (!window.ethereum) {
      setWalletMessage("Install MetaMask to connect your wallet.");
      return;
    }

    setConnecting(true);
    setWalletMessage("");
    try {
      const provider = new BrowserProvider(window.ethereum);
      const accounts = await provider.send("eth_requestAccounts", []);
      if (!accounts.length) throw new Error("No wallet account is available.");
      setWalletAddress(accounts[0]);
      const network = await provider.getNetwork();
      if (network.chainId !== BigInt(SEPOLIA_CHAIN_ID)) {
        setWalletMessage("Select Sepolia in MetaMask before buying.");
      }
    } catch (error) {
      setWalletMessage(error.shortMessage || error.message);
    } finally {
      setConnecting(false);
    }
  }

  function closeEvent() {
    if (!purchaseInProgress.current) setSelectedEvent(null);
  }

  async function buyTicket(event) {
    if (purchaseInProgress.current) return;
    if (!window.ethereum) {
      setPurchaseMessage("Install MetaMask to purchase a ticket.");
      return;
    }

    purchaseInProgress.current = true;
    setBuying(true);
    setTransactionHash("");
    setPurchaseMessage("Checking ticket availability…");
    try {
      const provider = new BrowserProvider(window.ethereum);
      const network = await provider.getNetwork();
      if (network.chainId !== BigInt(SEPOLIA_CHAIN_ID)) {
        throw new Error("Select the Sepolia network in MetaMask and try again.");
      }

      const signer = await provider.getSigner();
      setWalletAddress(await signer.getAddress());
      const contract = new Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
      const currentEvent = await contract.events(event.id);
      if (currentEvent.soldTickets >= currentEvent.totalTickets) {
        setSelectedEvent({ ...event, available: 0n });
        refreshEvents();
        throw new Error("This event is sold out.");
      }
      const price = formatEther(currentEvent.price);
      if (price !== event.price) {
        setSelectedEvent({ ...event, price });
        refreshEvents();
        throw new Error("The ticket price changed. Review the new price before buying.");
      }

      setPurchaseMessage("Approve the purchase in MetaMask.");
      const transaction = await contract.buyTicket(event.id, { value: currentEvent.price });
      setTransactionHash(transaction.hash);
      setPurchaseMessage("Transaction submitted. Waiting for a Sepolia confirmation…");
      let receipt;
      try {
        receipt = await transaction.wait();
      } catch (error) {
        if (error.code !== "TRANSACTION_REPLACED") throw error;
        setTransactionHash(error.replacement.hash);
        if (error.cancelled) throw new Error("The purchase transaction was replaced or cancelled.", { cause: error });
        receipt = error.receipt;
      }
      if (receipt?.status !== 1) throw new Error("The transaction did not succeed.");
      const purchase = receipt.logs
        .filter((log) => log.address.toLowerCase() === CONTRACT_ADDRESS.toLowerCase())
        .map((log) => contract.interface.parseLog(log))
        .find((log) => log?.name === "TicketPurchased");
      setPurchaseMessage(purchase
        ? `Purchase confirmed. Ticket #${purchase.args.ticketId} is in My Tickets.`
        : "Purchase confirmed. Open My Tickets to find your ticket ID.");
      setSelectedEvent(null);
      refreshEvents();
      refreshTickets();
    } catch (error) {
      setPurchaseMessage(error.code === "ACTION_REJECTED"
        ? "Purchase cancelled in MetaMask."
        : error.shortMessage || error.message);
    } finally {
      purchaseInProgress.current = false;
      setBuying(false);
    }
  }

  async function handleVerifyTicket(event) {
    event.preventDefault();
    const id = verifyTicketId.trim();
    if (!/^\d{1,78}$/.test(id) || BigInt(id) === 0n || BigInt(id) > MaxUint256) {
      setVerifyResult({ status: "Enter a valid positive ticket ID." });
      return;
    }

    setVerifyLoading(true);
    setVerifyResult(null);
    try {
      const ticket = await readContract.tickets(BigInt(id));
      if (ticket.buyer === ZeroAddress) {
        setVerifyResult({ status: "Ticket not found" });
        return;
      }

      const eventInfo = await readContract.events(ticket.eventId);
      setVerifyResult({
        status: ticket.used ? "Ticket already used" : "Valid ticket",
        id: BigInt(id).toString(),
        buyer: ticket.buyer,
        eventName: eventInfo.name,
      });
    } catch (error) {
      console.error(error);
      setVerifyResult({ status: "Unable to verify the ticket. Try again." });
    } finally {
      setVerifyLoading(false);
    }
  }

  return (
    <div className="app">
      <div className="announcement" role="status">
        <Sparkles size={14} />
        ETHEREUM SEPOLIA TESTNET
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
          <button className="wallet-btn" onClick={connectWallet} disabled={connecting}>
            <Wallet size={17} />
            {connecting ? "Connecting…" : shortAddress || "Connect Wallet"}
          </button>
          <button
            className="mobile-toggle"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X /> : <Menu />}
          </button>
        </div>
      </header>

      {walletMessage && <p className="notice container" role="status">{walletMessage}</p>}
      {purchaseMessage && !selectedEvent && (
        <p className="notice container" role="status">
          {purchaseMessage} {transactionHash && (
            <a href={`https://sepolia.etherscan.io/tx/${transactionHash}`} target="_blank" rel="noreferrer">
              View transaction
            </a>
          )}
        </p>
      )}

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
                <h2>EXPLORE <span>EVENTS</span></h2>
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

            <div className="event-grid">
              {filteredEvents.map((event) => (
                <article className="event-card" key={event.id}>
                  <div className="event-info">
                    <span className="section-label">EVENT #{event.id}</span>
                    <h3>{event.title}</h3>

                    <div className="event-bottom">
                      <div className="price">
                        <small>{event.available === 0n ? "SOLD OUT" : `${event.available} TICKETS LEFT`}</small>
                        <strong>{event.price} <span>ETH</span></strong>
                      </div>
                      <button
                        className="card-arrow"
                        onClick={() => { setPurchaseMessage(""); setTransactionHash(""); setSelectedEvent(event); }}
                        aria-label={`View ${event.title}`}
                      >
                        <ArrowUpRight size={23} />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {eventsLoading ? (
              <p role="status">Loading Sepolia events…</p>
            ) : eventsError ? (
              <div className="empty-state">
                <h3>Unable to load events</h3>
                <p role="alert">{eventsError}</p>
                <button onClick={refreshEvents}>Try again</button>
              </div>
            ) : filteredEvents.length === 0 && (
              <div className="empty-state">
                <Search size={35} />
                <h3>{events.length ? "No matching events" : "No events published"}</h3>
                {events.length > 0 && <button onClick={() => setSearch("")}>Clear search</button>}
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
                  <p>Check which wallet owns a ticket and whether it has been used.</p>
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
              <h2>Connect your wallet</h2>
              <p>Connect MetaMask to view tickets owned by your account.</p>
              <button className="primary-btn" onClick={connectWallet} disabled={connecting}>
                Connect Wallet
              </button>
            </div>
          ) : ticketsLoading ? (
            <p role="status">Loading your tickets from Sepolia…</p>
          ) : ticketsError ? (
            <div className="placeholder-card">
              <p role="alert">{ticketsError}</p>
              <button className="primary-btn" onClick={refreshTickets}>Try again</button>
            </div>
          ) : myTickets.length === 0 ? (
            <div className="placeholder-card">
              <Ticket size={48} />
              <h2>No tickets found</h2>
              <button className="primary-btn" onClick={() => navigate("events")}>
                Explore Events <ArrowRight size={18} />
              </button>
            </div>
          ) : (
            <div className="event-grid">
              {myTickets.map((ticket) => (
                <article className="event-card event-info" key={ticket.id}>
                  <Ticket size={24} />
                  <h2>{ticket.eventName}</h2>
                  <p>Ticket ID: #{ticket.id}</p>
                  <p>Event ID: #{ticket.eventId}</p>
                  <p>Status: {ticket.used ? "Used" : "Valid"}</p>
                </article>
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
            <p>Enter a ticket ID to read its owner and usage status from Sepolia.</p>
            <form className="verify-preview" onSubmit={handleVerifyTicket}>
              <input
                type="text"
                inputMode="numeric"
                placeholder="Enter Ticket ID"
                aria-label="Ticket ID"
                value={verifyTicketId}
                disabled={verifyLoading}
                onChange={(event) => {
                  setVerifyTicketId(event.target.value);
                  setVerifyResult(null);
                }}
              />
              <button type="submit" disabled={verifyLoading}>
                {verifyLoading ? "Verifying…" : "Verify"}
              </button>
            </form>

            {verifyResult && (
              <div className="verify-result" role="status">
                <h3>{verifyResult.status}</h3>
                {verifyResult.buyer && (
                  <>
                    <p>Ticket ID: #{verifyResult.id}</p>
                    <p>Event: {verifyResult.eventName}</p>
                    <p>Owner: {verifyResult.buyer}</p>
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
          onClick={closeEvent}
        >
          <dialog
            ref={modal}
            className="event-modal"
            aria-labelledby="event-title"
            onClick={(event) => {
              if (event.target === event.currentTarget) closeEvent();
              event.stopPropagation();
            }}
            onCancel={(event) => {
              event.preventDefault();
              closeEvent();
            }}
          >
            <button
              className="modal-close"
              onClick={closeEvent}
              aria-label="Close"
              disabled={buying}
            >
              <X />
            </button>

            <div className="modal-body">
              <span className="section-label">EVENT #{selectedEvent.id}</span>
              <h2 id="event-title">{selectedEvent.title}</h2>
              <p>Tickets available: {selectedEvent.available.toString()}</p>

              <div className="modal-price">
                <span>PRICE PER TICKET</span>
                <strong>{selectedEvent.price} ETH</strong>
              </div>

              <button
                className="primary-btn modal-buy"
                onClick={() => buyTicket(selectedEvent)}
                disabled={buying || selectedEvent.available === 0n}
              >
                {buying ? "Processing…" : selectedEvent.available === 0n ? "Sold Out" : "Buy Ticket"}
                <ArrowUpRight size={19} />
              </button>
              <small className="demo-note">
                Payment uses Sepolia test ETH. MetaMask will ask for confirmation.
              </small>
              {purchaseMessage && (
                <p role="status">{purchaseMessage} {transactionHash && (
                  <a href={`https://sepolia.etherscan.io/tx/${transactionHash}`} target="_blank" rel="noreferrer">
                    View transaction
                  </a>
                )}</p>
              )}
            </div>
          </dialog>
        </div>
      )}
    </div>
  );
}

export default App;
