import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Plus, Edit, Trash2, Download, Eye, Calendar } from 'lucide-react';
import axios from 'axios';
import jsPDF from 'jspdf';

const ResumePage = () => {
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchResumes();
  }, []);

  const fetchResumes = async () => {
    try {
      setLoading(true);
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
      const token = localStorage.getItem('token');
      
      const response = await axios.get(`${API_URL}/resume`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setResumes(response.data.data);
    } catch (error) {
      console.error('Error fetching resumes:', error);
    } finally {
      setLoading(false);
    }
  };

  const deleteResume = async (id) => {
    if (!confirm('Are you sure you want to delete this resume?')) return;
    
    try {
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
      const token = localStorage.getItem('token');
      
      await axios.delete(`${API_URL}/resume/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      fetchResumes();
    } catch (error) {
      console.error('Error deleting resume:', error);
    }
  };

  const downloadResume = async (id, fullName) => {
    try {
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
      const token = localStorage.getItem('token');
      
      const response = await axios.get(`${API_URL}/resume/${id}/export`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      const resume = response.data;
      const pdf = new jsPDF();
      
      let yPos = 20;
      const lineHeight = 7;
      const pageHeight = pdf.internal.pageSize.height;
      const margin = 20;
      
      // Helper function to check if we need a new page
      const checkPageBreak = (additionalHeight = lineHeight) => {
        if (yPos + additionalHeight > pageHeight - margin) {
          pdf.addPage();
          yPos = 20;
        }
      };
      
      // Personal Info - Name (Large, Bold)
      pdf.setFontSize(22);
      pdf.setFont('helvetica', 'bold');
      pdf.text(resume.personalInfo?.fullName || 'Resume', 105, yPos, { align: 'center' });
      yPos += 10;
      
      // Contact Information (Small)
      pdf.setFontSize(10);
      pdf.setFont('helvetica', 'normal');
      let contactInfo = [];
      if (resume.personalInfo?.email) contactInfo.push(resume.personalInfo.email);
      if (resume.personalInfo?.phone) contactInfo.push(resume.personalInfo.phone);
      if (resume.personalInfo?.location) contactInfo.push(resume.personalInfo.location);
      
      if (contactInfo.length > 0) {
        pdf.text(contactInfo.join(' | '), 105, yPos, { align: 'center' });
        yPos += 6;
      }
      
      // Links
      let links = [];
      if (resume.personalInfo?.linkedin) links.push('LinkedIn');
      if (resume.personalInfo?.github) links.push('GitHub');
      if (resume.personalInfo?.portfolio) links.push('Portfolio');
      
      if (links.length > 0) {
        pdf.text(links.join(' | '), 105, yPos, { align: 'center' });
        yPos += 10;
      } else {
        yPos += 5;
      }
      
      // Professional Summary
      if (resume.personalInfo?.summary) {
        checkPageBreak(15);
        pdf.setFontSize(14);
        pdf.setFont('helvetica', 'bold');
        pdf.text('PROFESSIONAL SUMMARY', 20, yPos);
        yPos += 8;
        
        pdf.setFontSize(10);
        pdf.setFont('helvetica', 'normal');
        const summaryLines = pdf.splitTextToSize(resume.personalInfo.summary, 170);
        summaryLines.forEach(line => {
          checkPageBreak();
          pdf.text(line, 20, yPos);
          yPos += lineHeight;
        });
        yPos += 5;
      }
      
      // Work Experience
      if (resume.experience && resume.experience.length > 0) {
        checkPageBreak(15);
        pdf.setFontSize(14);
        pdf.setFont('helvetica', 'bold');
        pdf.text('WORK EXPERIENCE', 20, yPos);
        yPos += 8;
        
        resume.experience.forEach(exp => {
          checkPageBreak(20);
          
          // Position & Company
          pdf.setFontSize(11);
          pdf.setFont('helvetica', 'bold');
          pdf.text(`${exp.position}`, 20, yPos);
          yPos += 6;
          
          pdf.setFontSize(10);
          pdf.setFont('helvetica', 'italic');
          pdf.text(`${exp.company}${exp.location ? ' - ' + exp.location : ''}`, 20, yPos);
          yPos += 6;
          
          // Dates
          pdf.setFont('helvetica', 'normal');
          const duration = `${exp.startDate || ''} - ${exp.current ? 'Present' : exp.endDate || ''}`;
          pdf.text(duration, 20, yPos);
          yPos += 6;
          
          // Description
          if (exp.description) {
            const descLines = pdf.splitTextToSize(exp.description, 170);
            descLines.forEach(line => {
              checkPageBreak();
              pdf.text(line, 20, yPos);
              yPos += lineHeight;
            });
          }
          yPos += 5;
        });
      }
      
      // Education
      if (resume.education && resume.education.length > 0) {
        checkPageBreak(15);
        pdf.setFontSize(14);
        pdf.setFont('helvetica', 'bold');
        pdf.text('EDUCATION', 20, yPos);
        yPos += 8;
        
        resume.education.forEach(edu => {
          checkPageBreak(15);
          
          pdf.setFontSize(11);
          pdf.setFont('helvetica', 'bold');
          pdf.text(`${edu.degree}${edu.field ? ' in ' + edu.field : ''}`, 20, yPos);
          yPos += 6;
          
          pdf.setFontSize(10);
          pdf.setFont('helvetica', 'italic');
          pdf.text(edu.institution, 20, yPos);
          yPos += 6;
          
          pdf.setFont('helvetica', 'normal');
          const eduDuration = `${edu.startDate || ''} - ${edu.current ? 'Present' : edu.endDate || ''}${edu.gpa ? ' | GPA: ' + edu.gpa : ''}`;
          pdf.text(eduDuration, 20, yPos);
          yPos += 8;
        });
      }
      
      // Skills
      if (resume.skills) {
        checkPageBreak(15);
        pdf.setFontSize(14);
        pdf.setFont('helvetica', 'bold');
        pdf.text('SKILLS', 20, yPos);
        yPos += 8;
        
        pdf.setFontSize(10);
        pdf.setFont('helvetica', 'normal');
        
        if (resume.skills.technical && resume.skills.technical.length > 0) {
          checkPageBreak();
          pdf.setFont('helvetica', 'bold');
          pdf.text('Technical: ', 20, yPos);
          pdf.setFont('helvetica', 'normal');
          const techSkills = pdf.splitTextToSize(resume.skills.technical.join(', '), 150);
          pdf.text(techSkills, 45, yPos);
          yPos += lineHeight * techSkills.length;
        }
        
        if (resume.skills.soft && resume.skills.soft.length > 0) {
          checkPageBreak();
          pdf.setFont('helvetica', 'bold');
          pdf.text('Soft Skills: ', 20, yPos);
          pdf.setFont('helvetica', 'normal');
          const softSkills = pdf.splitTextToSize(resume.skills.soft.join(', '), 150);
          pdf.text(softSkills, 45, yPos);
          yPos += lineHeight * softSkills.length;
        }
        
        if (resume.skills.languages && resume.skills.languages.length > 0) {
          checkPageBreak();
          pdf.setFont('helvetica', 'bold');
          pdf.text('Languages: ', 20, yPos);
          pdf.setFont('helvetica', 'normal');
          const langs = pdf.splitTextToSize(resume.skills.languages.join(', '), 150);
          pdf.text(langs, 45, yPos);
          yPos += lineHeight * langs.length;
        }
        yPos += 5;
      }
      
      // Projects
      if (resume.projects && resume.projects.length > 0) {
        checkPageBreak(15);
        pdf.setFontSize(14);
        pdf.setFont('helvetica', 'bold');
        pdf.text('PROJECTS', 20, yPos);
        yPos += 8;
        
        resume.projects.forEach(proj => {
          checkPageBreak(15);
          
          pdf.setFontSize(11);
          pdf.setFont('helvetica', 'bold');
          pdf.text(proj.name, 20, yPos);
          yPos += 6;
          
          if (proj.description) {
            pdf.setFontSize(10);
            pdf.setFont('helvetica', 'normal');
            const projDesc = pdf.splitTextToSize(proj.description, 170);
            projDesc.forEach(line => {
              checkPageBreak();
              pdf.text(line, 20, yPos);
              yPos += lineHeight;
            });
          }
          
          if (proj.technologies && proj.technologies.length > 0) {
            checkPageBreak();
            pdf.setFont('helvetica', 'italic');
            pdf.text(`Technologies: ${proj.technologies.join(', ')}`, 20, yPos);
            yPos += 6;
          }
          
          yPos += 5;
        });
      }
      
      // Certifications
      if (resume.certifications && resume.certifications.length > 0) {
        checkPageBreak(15);
        pdf.setFontSize(14);
        pdf.setFont('helvetica', 'bold');
        pdf.text('CERTIFICATIONS', 20, yPos);
        yPos += 8;
        
        resume.certifications.forEach(cert => {
          checkPageBreak(10);
          
          pdf.setFontSize(11);
          pdf.setFont('helvetica', 'bold');
          pdf.text(cert.name, 20, yPos);
          yPos += 6;
          
          pdf.setFontSize(10);
          pdf.setFont('helvetica', 'normal');
          pdf.text(`${cert.issuer}${cert.date ? ' - ' + cert.date : ''}`, 20, yPos);
          yPos += 8;
        });
      }
      
      // Save PDF
      pdf.save(`Resume-${fullName.replace(/\s+/g, '-')}.pdf`);
    } catch (error) {
      console.error('Error downloading resume:', error);
      alert('Error downloading resume. Please try again.');
    }
  };

  const viewResume = (id) => {
    // Open in new tab or navigate to view page
    window.open(`/dashboard/resume/view/${id}`, '_blank');
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
            <FileText className="w-8 h-8 text-blue-600 dark:text-blue-400" />
            My Resumes
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Manage and create professional resumes</p>
        </div>
        <Link
          to="/dashboard/resume/builder"
          className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition flex items-center gap-2 font-medium"
        >
          <Plus className="w-5 h-5" />
          Create Resume
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 dark:text-gray-400 text-sm font-medium">Total Resumes</p>
              <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">{resumes.length}</p>
            </div>
            <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
              <FileText className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 dark:text-gray-400 text-sm font-medium">Last Updated</p>
              <p className="text-lg font-bold text-gray-900 dark:text-white mt-1">
                {resumes.length > 0 ? formatDate(resumes[0].updatedAt) : 'N/A'}
              </p>
            </div>
            <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center">
              <Calendar className="w-6 h-6 text-green-600 dark:text-green-400" />
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 dark:text-gray-400 text-sm font-medium">Downloads</p>
              <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">0</p>
            </div>
            <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/30 rounded-lg flex items-center justify-center">
              <Download className="w-6 h-6 text-purple-600 dark:text-purple-400" />
            </div>
          </div>
        </div>
      </div>

      {/* Resumes Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 animate-pulse">
              <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-3/4 mb-4"></div>
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/2 mb-2"></div>
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-2/3"></div>
            </div>
          ))}
        </div>
      ) : resumes.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-12 text-center">
          <FileText className="w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">No resumes yet</h3>
          <p className="text-gray-600 dark:text-gray-400 mb-6">Create your first professional resume</p>
          <Link
            to="/dashboard/resume/builder"
            className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
          >
            <Plus className="w-5 h-5" />
            Create Your First Resume
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {resumes.map((resume) => (
            <div key={resume._id} className="bg-white dark:bg-gray-800 rounded-lg shadow-sm hover:shadow-lg dark:hover:bg-gray-700 transition group">
              <div className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
                    <FileText className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition">
                    <button
                      onClick={() => viewResume(resume._id)}
                      className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 p-2 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded"
                      title="View Resume"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <Link
                      to={`/dashboard/resume/builder/${resume._id}`}
                      className="text-green-600 dark:text-green-400 hover:text-green-700 dark:hover:text-green-300 p-2 hover:bg-green-50 dark:hover:bg-green-900/20 rounded"
                      title="Edit Resume"
                    >
                      <Edit className="w-4 h-4" />
                    </Link>
                    <button
                      onClick={() => deleteResume(resume._id)}
                      className="text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 p-2 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
                      title="Delete Resume"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">
                  {resume.personalInfo?.fullName || 'Untitled Resume'}
                </h3>
                
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-3 line-clamp-2">
                  {resume.personalInfo?.summary || 'No summary available'}
                </p>

                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 mb-4">
                  <span>Updated {formatDate(resume.updatedAt)}</span>
                  <span>{resume.experience?.length || 0} experiences</span>
                </div>

                <div className="flex gap-2">
                  <Link
                    to={`/dashboard/resume/builder/${resume._id}`}
                    className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition text-sm font-medium flex items-center justify-center gap-2"
                  >
                    <Edit className="w-4 h-4" />
                    Edit
                  </Link>
                  <button
                    onClick={() => downloadResume(resume._id, resume.personalInfo?.fullName || 'resume')}
                    className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition text-sm font-medium flex items-center justify-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    Download
                  </button>
                </div>
              </div>

              {resume.template && (
                <div className="px-6 pb-4">
                  <span className="text-xs bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 px-2 py-1 rounded-full font-medium">
                    Template: {resume.template}
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ResumePage;
