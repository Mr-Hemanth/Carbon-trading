import React, { useEffect, useState } from 'react';
import '../styles/SellersList.css'; // Import the CSS styles

const SellersList = () => {
    const [sellers, setSellers] = useState([]); // State to hold fetched sellers
    const [searchTerm, setSearchTerm] = useState(''); // State for the search term

    // Fetch sellers from backend API
    useEffect(() => {
        const fetchSellers = async () => {
            try {
                const response = await fetch('http://localhost:4000/sellers');
                const data = await response.json();
                setSellers(data); // Set the fetched sellers into state
            } catch (error) {
                console.error('Error fetching sellers:', error);
            }
        };

        fetchSellers();
    }, []); // Only runs once when component mounts

    // Handle search input changes
    const handleSearch = (e) => {
        setSearchTerm(e.target.value);
    };

    // Filter sellers by search term
    const filteredSellers = sellers.filter(seller =>
        seller.companyName.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="sellers-list-container">
            <h2>Sellers List</h2>
            {/* Search Bar */}
            <input
                type="text"
                placeholder="Search by Company Name..."
                value={searchTerm}
                onChange={handleSearch}
                className="search-bar"
            />
            {/* Display Sellers */}
            <div className="company-cards">
                {filteredSellers.length > 0 ? (
                    filteredSellers.map((company, index) => (
                        <div key={index} className="company-card">
                            <h3>{company.companyName}</h3>
                            <p>Emissions Available: {company.emissionsAvailable} tons</p>
                            <p>Due Date: {new Date(company.dueDate).toLocaleDateString()}</p>
                            <p>Price: ${company.price.toFixed(2)}</p>
                            <p>Industry: {company.industry}</p>
                        </div>
                    ))
                ) : (
                    <p>No sellers found.</p>
                )}
            </div>
        </div>
    );
};

export default SellersList;
