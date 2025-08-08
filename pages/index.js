import Head from 'next/head';
import { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useRouter } from 'next/router';

export default function Home() {
  const { token, loading: authLoading, logout } = useContext(AuthContext);
  const router = useRouter();

  // Redirect to login if not authenticated and not loading auth state
  useEffect(() => {
    if (!authLoading && !token) {
      router.push('/login');
    }
  }, [token, authLoading, router]);

  // --- State variables for contact form inputs ---
  const [newFirstName, setNewFirstName] = useState('');
  const [newLastName, setNewLastName] = useState('');
  const [newCompany, setNewCompany] = useState('');
  const [newLinkedinUrl, setNewLinkedinUrl] = useState('');
  const [newNotes, setNewNotes] = useState('');
  const [contactFormLoading, setContactFormLoading] = useState(false);
  const [contactFormError, setContactFormError] = useState('');

  // --- State variables for list of contacts ---
  const [contacts, setContacts] = useState([]);
  const [contactsLoading, setContactsLoading] = useState(true);
  const [contactsError, setContactsError] = useState('');

  // --- State variables for draft generation ---
  const [selectedContactId, setSelectedContactId] = useState('');
  const [contextPoints, setContextPoints] = useState('');
  const [desiredTone, setDesiredTone] = useState('professional');
  const [generatedDraft, setGeneratedDraft] = useState('');
  const [draftLoading, setDraftLoading] = useState(false);
  const [draftError, setDraftError] = useState('');

  // --- State variables for draft history ---
  const [draftHistory, setDraftHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');

  // NEW: State variable for editing a contact
  const [editingContact, setEditingContact] = useState(null);

  // Define the backend URL using a helper
  const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';

  // --- NEW: Helper function to create authenticated fetch requests ---
  const authFetch = async (url, options = {}) => {
    if (!token) {
      setContactFormError('Not authenticated. Please log in.');
      router.push('/login');
      throw new Error('No token available');
    }
    const headers = {
      ...options.headers,
      'Authorization': `Bearer ${token}`,
    };
    const response = await fetch(url, { ...options, headers });
    if (response.status === 401 || response.status === 403) {
      logout();
      throw new Error('Authentication failed. Please log in again.');
    }
    return response;
  };

  // --- Function to fetch all contacts from backend (MODIFIED) ---
  const fetchContacts = async () => {
    if (!token) return;

    setContactsLoading(true);
    setContactsError('');
    try {
      const response = await authFetch(`${BACKEND_URL}/api/contacts/`);
      if (!response.ok) {
        throw new Error('Failed to fetch contacts.');
      }
      const data = await response.json();
      setContacts(data);
      if (data.length > 0 && !selectedContactId) {
        setSelectedContactId(data[0].id);
      } else if (data.length === 0) {
        setSelectedContactId('');
      }
    } catch (err) {
      setContactsError(err.message);
    } finally {
      setContactsLoading(false);
    }
  };

  // --- Function to handle new contact submission (MODIFIED) ---
  const handleCreateContact = async (e) => {
    e.preventDefault();
    setContactFormLoading(true);
    setContactFormError('');
    try {
      const response = await authFetch(`${BACKEND_URL}/api/contacts/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          first_name: newFirstName,
          last_name: newLastName,
          company: newCompany,
          linkedin_url: newLinkedinUrl || null,
          notes: newNotes || null,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to create contact.');
      }

      await fetchContacts();
      setNewFirstName('');
      setNewLastName('');
      setNewCompany('');
      setNewLinkedinUrl('');
      setNewNotes('');
      alert('Contact created successfully!');

    } catch (err) {
      setContactFormError(err.message);
    } finally {
      setContactFormLoading(false);
    }
  };

  // NEW: Function to handle updating an existing contact
  const handleUpdateContact = async (e) => {
    e.preventDefault();
    setContactFormLoading(true);
    setContactFormError('');
    try {
        const response = await authFetch(`${BACKEND_URL}/api/contacts/${editingContact.id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                first_name: newFirstName,
                last_name: newLastName,
                company: newCompany,
                linkedin_url: newLinkedinUrl || null,
                notes: newNotes || null,
            }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Failed to update contact.');
        }

        await fetchContacts();
        setEditingContact(null);
        setNewFirstName('');
        setNewLastName('');
        setNewCompany('');
        setNewLinkedinUrl('');
        setNewNotes('');
        alert('Contact updated successfully!');

    } catch (err) {
        setContactFormError(err.message);
    } finally {
        setContactFormLoading(false);
    }
};

  // NEW: Function to handle edit button click
  const handleEditClick = (contact) => {
      setEditingContact(contact);
      setNewFirstName(contact.first_name);
      setNewLastName(contact.last_name);
      setNewCompany(contact.company);
      setNewLinkedinUrl(contact.linkedin_url);
      setNewNotes(contact.notes);
  };

  // NEW: Function to handle deleting a contact
  const handleDeleteContact = async (contactId) => {
    if (!confirm('Are you sure you want to delete this contact and all associated drafts?')) {
        return;
    }
    try {
        const response = await authFetch(`${BACKEND_URL}/api/contacts/${contactId}`, {
            method: 'DELETE',
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(errorText || 'Failed to delete contact.');
        }

        await fetchContacts();
        setSelectedContactId('');
        alert('Contact deleted successfully!');
    } catch (err) {
        setContactsError(err.message);
    }
  };

  // --- Function to fetch draft history for selected contact (MODIFIED) ---
  const fetchDraftHistory = async (contactId) => {
    if (!contactId || !token) {
      setDraftHistory([]);
      return;
    }
    setHistoryLoading(true);
    setHistoryError('');
    try {
      const response = await authFetch(`${BACKEND_URL}/api/contacts/${contactId}/drafts`);
      if (!response.ok) {
        throw new Error('Failed to fetch draft history.');
      }
      const data = await response.json();
      setDraftHistory(data);
    } catch (err) {
      setHistoryError(err.message);
    } finally {
      setHistoryLoading(false);
    }
  };

  // --- Function to handle draft generation submission (MODIFIED) ---
  const handleGenerateDraft = async (e) => {
    e.preventDefault();
    setDraftLoading(true);
    setDraftError('');
    setGeneratedDraft('');

    if (!selectedContactId) {
      setDraftError('Please select a contact.');
      setDraftLoading(false);
      return;
    }
    if (!token) {
        setDraftError('Not authenticated. Please log in.');
        setDraftLoading(false);
        router.push('/login');
        return;
    }

    try {
      const requestBody = {
        contact_id: selectedContactId,
        context_points: contextPoints.split('\n').filter(p => p.trim() !== ''),
        desired_tone: desiredTone,
      };

      const response = await authFetch(`${BACKEND_URL}/api/drafts/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Something went wrong with draft generation.');
      }

      const data = await response.json();
      setGeneratedDraft(data.draft_text);
      await fetchDraftHistory(selectedContactId);

    } catch (err) {
      setDraftError(err.message);
    } finally {
      setDraftLoading(false);
    }
  };

  // --- Function to copy text to clipboard ---
  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    alert('Draft copied to clipboard!');
  };

  // --- useEffect to fetch contacts on component mount and when token/selectedContactId changes ---
  useEffect(() => {
    if (token) {
      fetchContacts();
    }
  }, [token]);

  // useEffect to fetch draft history when selectedContactId changes
  useEffect(() => {
    if (selectedContactId && token) {
      fetchDraftHistory(selectedContactId);
    } else {
      setDraftHistory([]);
    }
  }, [selectedContactId, token]);


  // --- Conditional rendering based on authentication status ---
  if (authLoading) {
    return <div className="min-h-screen bg-gray-100 flex items-center justify-center text-xl font-semibold text-gray-700">Loading authentication...</div>;
  }

  if (!token) {
    return null;
  }


  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4 font-inter antialiased">
      <Head>
        <title>ContextualConnect.AI</title>
        <meta name="description" content="AI-Powered Smart Networking & Sales Assistant" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <main className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-8">

        {/* Logout Button */}
        <div className="md:col-span-2 text-right mb-4">
          <button
            onClick={logout}
            className="bg-red-500 text-white py-1 px-3 rounded-md font-semibold hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 text-sm transition-colors"
          >
            Logout
          </button>
        </div>

        {/* Column 1: Contact Management */}
        <div className="p-6 rounded-xl border border-gray-200">
          <h1 className="text-2xl font-bold text-gray-800 mb-6 text-center">Manage Contacts</h1>

          {/* Create or Edit Contact Form */}
          <section className="mb-8 p-4 border border-gray-200 rounded-lg shadow-sm bg-gray-50">
              <div className="flex justify-between items-center mb-4">
                  <h2 className="text-xl font-semibold text-gray-700">
                      {editingContact ? 'Edit Contact' : 'Create New Contact'}
                  </h2>
                  {editingContact && (
                      <button
                          onClick={() => setEditingContact(null)}
                          className="text-gray-500 hover:text-gray-700 text-sm"
                      >
                          Cancel
                      </button>
                  )}
              </div>
              <form onSubmit={editingContact ? handleUpdateContact : handleCreateContact} className="space-y-3">
                  <input type="text" placeholder="First Name" value={newFirstName} onChange={(e) => setNewFirstName(e.target.value)} className="block w-full border border-gray-300 rounded-md shadow-sm p-2" required />
                  <input type="text" placeholder="Last Name" value={newLastName} onChange={(e) => setNewLastName(e.target.value)} className="block w-full border border-gray-300 rounded-md shadow-sm p-2" required />
                  <input type="text" placeholder="Company" value={newCompany} onChange={(e) => setNewCompany(e.target.value)} className="block w-full border border-gray-300 rounded-md shadow-sm p-2" required />
                  <input type="url" placeholder="LinkedIn URL (Optional)" value={newLinkedinUrl} onChange={(e) => setNewLinkedinUrl(e.target.value)} className="block w-full border border-gray-300 rounded-md shadow-sm p-2" />
                  <textarea placeholder="Notes (Optional)" rows="2" value={newNotes} onChange={(e) => setNewNotes(e.target.value)} className="block w-full border border-gray-300 rounded-md shadow-sm p-2"></textarea>
                  <button type="submit" className="w-full bg-blue-600 text-white py-2 rounded-lg font-semibold hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 transition-colors" disabled={contactFormLoading}>
                      {contactFormLoading ? 'Saving...' : (editingContact ? 'Update Contact' : 'Add Contact')}
                  </button>
                  {contactFormError && <p className="text-red-500 text-sm text-center">{contactFormError}</p>}
              </form>
          </section>

          {/* List Existing Contacts */}
          <section className="p-4 border border-gray-200 rounded-lg shadow-sm bg-gray-50">
            <h2 className="text-xl font-semibold text-gray-700 mb-4">Your Contacts</h2>
            {contactsLoading && <p className="text-center text-gray-600">Loading contacts...</p>}
            {contactsError && <p className="text-red-500 text-sm text-center">{contactsError}</p>}
            {contacts.length === 0 && !contactsLoading && !contactsError && (
              <p className="text-gray-600 text-center">No contacts added yet. Use the form above!</p>
            )}
            <ul className="space-y-2">
              {contacts.map((contact) => (
                <li key={contact.id} className="bg-white p-4 border border-gray-200 rounded-lg shadow-sm flex justify-between items-center transition-shadow hover:shadow-md">
                    <div className="flex-grow">
                        <p className="font-medium text-gray-800">{contact.first_name} {contact.last_name}</p>
                        <p className="text-sm text-gray-600">{contact.company}</p>
                    </div>
                    <div className="flex items-center space-x-2">
                        <button
                            onClick={() => handleEditClick(contact)}
                            className="text-blue-500 hover:text-blue-700 text-sm focus:outline-none"
                        >
                            Edit
                        </button>
                        <button
                            onClick={() => handleDeleteContact(contact.id)}
                            className="text-red-500 hover:text-red-700 text-sm focus:outline-none"
                        >
                            Delete
                        </button>
                        <input
                            type="radio"
                            name="selectedContact"
                            value={contact.id}
                            checked={selectedContactId === contact.id}
                            onChange={() => setSelectedContactId(contact.id)}
                            className="form-radio h-4 w-4 text-blue-600"
                        />
                    </div>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Column 2: Draft Generation & History */}
        <div className="p-6 rounded-xl border border-gray-200">
          <h1 className="text-2xl font-bold text-gray-800 mb-6 text-center">Generate Draft</h1>

          {/* Draft Generation Form */}
          <section className="mb-8 p-4 border border-gray-200 rounded-lg shadow-sm bg-gray-50">
            <h2 className="text-xl font-semibold text-gray-700 mb-4">New Draft</h2>
            {!selectedContactId && contacts.length > 0 && (
              <p className="text-orange-600 text-sm mb-4">Please select a contact from the "Your Contacts" list.</p>
            )}
            {contacts.length === 0 && !contactsLoading && (
              <p className="text-orange-600 text-sm mb-4">No contacts available. Please add a contact first.</p>
            )}
            <form onSubmit={handleGenerateDraft} className="space-y-4">
              <div>
                <label htmlFor="contextPoints" className="block text-sm font-medium text-gray-700">
                  Key Context Points (one per line)
                </label>
                <textarea
                  id="contextPoints"
                  rows="4"
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 focus:ring-blue-500 focus:border-blue-500"
                  value={contextPoints}
                  onChange={(e) => setContextPoints(e.target.value)}
                  placeholder="e.g.,
- Recently posted about sustainable tech on LinkedIn
- Company just announced Series B funding
- Shares a common connection, [Name]"
                  required
                ></textarea>
              </div>

              <div>
                <label htmlFor="desiredTone" className="block text-sm font-medium text-gray-700">Desired Tone</label>
                <select
                  id="desiredTone"
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 focus:ring-blue-500 focus:border-blue-500"
                  value={desiredTone}
                  onChange={(e) => setDesiredTone(e.target.value)}
                >
                  <option value="professional">Professional</option>
                  <option value="casual">Casual</option>
                  <option value="direct">Direct</option>
                  <option value="friendly">Friendly</option>
                </select>
              </div>

              <button
                type="submit"
                className="w-full bg-blue-600 text-white py-2 px-4 rounded-md font-semibold hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 transition-colors"
                disabled={draftLoading || !selectedContactId}
              >
                {draftLoading ? 'Generating...' : 'Generate Draft'}
              </button>

              {draftError && (
                <p className="text-red-500 text-sm text-center mt-4">Error: {draftError}</p>
              )}
            </form>
          </section>

          {/* AI Response Display (for newly generated draft) */}
          {generatedDraft && (
            <div className="mt-8 border-t pt-6">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">Recently Generated Draft:</h2>
              <div className="bg-gray-50 p-4 rounded-md border border-gray-200 whitespace-pre-wrap break-words">
                {generatedDraft}
              </div>
              <button
                onClick={() => copyToClipboard(generatedDraft)}
                className="mt-4 w-full bg-green-600 text-white py-2 px-4 rounded-md font-semibold hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 transition-colors"
              >
                Copy to Clipboard
              </button>
            </div>
          )}

          {/* Draft History */}
          <section className="mt-8 p-4 border border-gray-200 rounded-lg shadow-sm bg-gray-50">
            <h2 className="text-xl font-semibold text-gray-700 mb-4">Draft History (for selected contact)</h2>
            {historyLoading && <p className="text-center text-gray-600">Loading history...</p>}
            {historyError && <p className="text-red-500 text-sm text-center">{historyError}</p>}
            {draftHistory.length === 0 && !historyLoading && !historyError && (
              <p className="text-gray-600 text-center">No drafts generated for this contact yet.</p>
            )}
            <ul className="space-y-4">
              {draftHistory.map((draft) => (
                <li key={draft.draft_id} className="bg-white p-3 border border-gray-300 rounded-md">
                  <p className="text-sm text-gray-500 mb-1">
                    Generated: {new Date(draft.generated_at).toLocaleString()} | Tone: {draft.desired_tone}
                  </p>
                  <p className="text-sm text-gray-700 mb-2">Context: {draft.context_used}</p>
                  <div className="bg-gray-100 p-3 rounded-md border border-gray-200 whitespace-pre-wrap break-words text-gray-800">
                    {draft.draft_text}
                  </div>
                  <button
                    onClick={() => copyToClipboard(draft.draft_text)}
                    className="mt-2 text-blue-600 hover:underline text-sm"
                  >
                    Copy
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>
    </div>
  );
}