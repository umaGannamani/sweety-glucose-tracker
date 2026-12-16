
import { UserRound, Mail, ShieldCheck } from "lucide-react";
import { useAuth } from "../context/useAuth";
import "../styles/Profile.css";

const Profile = () => {
  const { user } = useAuth();

  return (
    <div className="profile-page">
      <div className="profile-heading">
        <h1>My Profile</h1>
        <p>View your personal account information.</p>
      </div>

      <div className="profile-card">
        <div className="profile-avatar">
          {user?.name?.charAt(0)?.toUpperCase() || "U"}
        </div>

        <h2>{user?.name || "User"}</h2>
        <p className="profile-subtitle">Personal Account</p>

        <div className="profile-details">
          <div className="profile-detail">
            <UserRound size={20} />
            <div>
              <span>Full Name</span>
              <strong>{user?.name || "Not available"}</strong>
            </div>
          </div>

          <div className="profile-detail">
            <Mail size={20} />
            <div>
              <span>Email Address</span>
              <strong>{user?.email || "Not available"}</strong>
            </div>
          </div>

          <div className="profile-detail">
            <ShieldCheck size={20} />
            <div>
              <span>Account Type</span>
              <strong>Personal Account</strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;