import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { 
  ArrowLeft, 
  Download, 
  Edit, 
  Mail, 
  Phone, 
  MapPin, 
  Linkedin, 
  Github, 
  Globe,
  Briefcase,
  GraduationCap,
  Award,
  Code
} from 'lucide-react';
import axios from 'axios';
import jsPDF from 'jspdf';

const ResumeViewPage = () => {
  const { id } = useParams();
  const [resume, setResume] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchResume();
  }, [id]);

  const fetchResume = async () => {
    try {
      setLoading(true);
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
      const token = localStorage.getItem('token');
      
      const response = await axios.get(`${API_URL}/resume/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setResume(response.data.data);
    } catch (error) {
      console.error('Error fetching resume:', error);
    } finally {
      setLoading(false);
    }
  };

  const downloadResume = async () => {
    try {
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
      const token = localStorage.getItem('token');
      
      const response = await axios.get(`${API_URL}/resume/${id}/export`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      const resumeData = response.data;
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
      pdf.text(resumeData.personalInfo?.fullName || 'Resume', 105, yPos, { align: 'center' });
      yPos += 10;
      
      // Contact Information (Small)
      pdf.setFontSize(10);
      pdf.setFont('helvetica', 'normal');
      let contactInfo = [];
      if (resumeData.personalInfo?.email) contactInfo.push(resumeData.personalInfo.email);
      if (resumeData.personalInfo?.phone) contactInfo.push(resumeData.personalInfo.phone);
      if (resumeData.personalInfo?.location) contactInfo.push(resumeData.personalInfo.location);
      
      if (contactInfo.length > 0) {
        pdf.text(contactInfo.join(' | '), 105, yPos, { align: 'center' });
        yPos += 6;
      }
      
      // Links
      let links = [];
      if (resumeData.personalInfo?.linkedin) links.push('LinkedIn');
      if (resumeData.personalInfo?.github) links.push('GitHub');
      if (resumeData.personalInfo?.portfolio) links.push('Portfolio');
      
      if (links.length > 0) {
        pdf.text(links.join(' | '), 105, yPos, { align: 'center' });
        yPos += 10;
      } else {
        yPos += 5;
      }
      
      // Professional Summary
      if (resumeData.personalInfo?.summary) {
        checkPageBreak(15);
        pdf.setFontSize(14);
        pdf.setFont('helvetica', 'bold');
        pdf.text('PROFESSIONAL SUMMARY', 20, yPos);
        yPos += 8;
        
        pdf.setFontSize(10);
        pdf.setFont('helvetica', 'normal');
        const summaryLines = pdf.splitTextToSize(resumeData.personalInfo.summary, 170);
        summaryLines.forEach(line => {
          checkPageBreak();
          pdf.text(line, 20, yPos);
          yPos += lineHeight;
        });
        yPos += 5;
      }
      
      // Work Experience
      if (resumeData.experience && resumeData.experience.length > 0) {
        checkPageBreak(15);
        pdf.setFontSize(14);
        pdf.setFont('helvetica', 'bold');
        pdf.text('WORK EXPERIENCE', 20, yPos);
        yPos += 8;
        
        resumeData.experience.forEach(exp => {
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
      if (resumeData.education && resumeData.education.length > 0) {
        checkPageBreak(15);
        pdf.setFontSize(14);
        pdf.setFont('helvetica', 'bold');
        pdf.text('EDUCATION', 20, yPos);
        yPos += 8;
        
        resumeData.education.forEach(edu => {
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
      if (resumeData.skills) {
        checkPageBreak(15);
        pdf.setFontSize(14);
        pdf.setFont('helvetica', 'bold');
        pdf.text('SKILLS', 20, yPos);
        yPos += 8;
        
        pdf.setFontSize(10);
        pdf.setFont('helvetica', 'normal');
        
        if (resumeData.skills.technical && resumeData.skills.technical.length > 0) {
          checkPageBreak();
          pdf.setFont('helvetica', 'bold');
          pdf.text('Technical: ', 20, yPos);
          pdf.setFont('helvetica', 'normal');
          const techSkills = pdf.splitTextToSize(resumeData.skills.technical.join(', '), 150);
          pdf.text(techSkills, 45, yPos);
          yPos += lineHeight * techSkills.length;
        }
        
        if (resumeData.skills.soft && resumeData.skills.soft.length > 0) {
          checkPageBreak();
          pdf.setFont('helvetica', 'bold');
          pdf.text('Soft Skills: ', 20, yPos);
          pdf.setFont('helvetica', 'normal');
          const softSkills = pdf.splitTextToSize(resumeData.skills.soft.join(', '), 150);
          pdf.text(softSkills, 45, yPos);
          yPos += lineHeight * softSkills.length;
        }
        
        if (resumeData.skills.languages && resumeData.skills.languages.length > 0) {
          checkPageBreak();
          pdf.setFont('helvetica', 'bold');
          pdf.text('Languages: ', 20, yPos);
          pdf.setFont('helvetica', 'normal');
          const langs = pdf.splitTextToSize(resumeData.skills.languages.join(', '), 150);
          pdf.text(langs, 45, yPos);
          yPos += lineHeight * langs.length;
        }
        yPos += 5;
      }
      
      // Projects
      if (resumeData.projects && resumeData.projects.length > 0) {
        checkPageBreak(15);
        pdf.setFontSize(14);
        pdf.setFont('helvetica', 'bold');
        pdf.text('PROJECTS', 20, yPos);
        yPos += 8;
        
        resumeData.projects.forEach(proj => {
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
      if (resumeData.certifications && resumeData.certifications.length > 0) {
        checkPageBreak(15);
        pdf.setFontSize(14);
        pdf.setFont('helvetica', 'bold');
        pdf.text('CERTIFICATIONS', 20, yPos);
        yPos += 8;
        
        resumeData.certifications.forEach(cert => {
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
      pdf.save(`Resume-${resume.personalInfo?.fullName.replace(/\s+/g, '-')}.pdf`);
    } catch (error) {
      console.error('Error downloading resume:', error);
      alert('Error downloading resume. Please try again.');
    }
  };

  const formatDate = (date) => {
    if (!date) return 'Present';
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short'
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!resume) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600 dark:text-gray-400">Resume not found</p>
        <Link to="/dashboard/resume" className="text-blue-600 hover:underline mt-4 inline-block">
          Back to Resumes
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header Actions */}
      <div className="flex items-center justify-between">
        <Link
          to="/dashboard/resume"
          className="flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Resumes
        </Link>
        <div className="flex gap-3">
          <Link
            to={`/dashboard/resume/builder/${id}`}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition flex items-center gap-2"
          >
            <Edit className="w-4 h-4" />
            Edit
          </Link>
          <button
            onClick={downloadResume}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            Download
          </button>
        </div>
      </div>

      {/* Resume Content */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8 md:p-12">
        {/* Personal Info */}
        <div className="mb-8 text-center md:text-left">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
            {resume.personalInfo?.fullName}
          </h1>
          
          <div className="flex flex-wrap gap-4 justify-center md:justify-start text-sm text-gray-600 dark:text-gray-400 mt-4">
            {resume.personalInfo?.email && (
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4" />
                <a href={`mailto:${resume.personalInfo.email}`} className="hover:text-blue-600">
                  {resume.personalInfo.email}
                </a>
              </div>
            )}
            {resume.personalInfo?.phone && (
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4" />
                <span>{resume.personalInfo.phone}</span>
              </div>
            )}
            {resume.personalInfo?.location && (
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                <span>{resume.personalInfo.location}</span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-3 justify-center md:justify-start mt-3">
            {resume.personalInfo?.linkedin && (
              <a
                href={resume.personalInfo.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-blue-600 hover:underline text-sm"
              >
                <Linkedin className="w-4 h-4" />
                LinkedIn
              </a>
            )}
            {resume.personalInfo?.github && (
              <a
                href={resume.personalInfo.github}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:underline text-sm"
              >
                <Github className="w-4 h-4" />
                GitHub
              </a>
            )}
            {resume.personalInfo?.portfolio && (
              <a
                href={resume.personalInfo.portfolio}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:underline text-sm"
              >
                <Globe className="w-4 h-4" />
                Portfolio
              </a>
            )}
          </div>

          {resume.personalInfo?.summary && (
            <p className="mt-6 text-gray-700 dark:text-gray-300 leading-relaxed">
              {resume.personalInfo.summary}
            </p>
          )}
        </div>

        {/* Experience */}
        {resume.experience && resume.experience.length > 0 && (
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <Briefcase className="w-6 h-6 text-blue-600" />
              Experience
            </h2>
            <div className="space-y-6">
              {resume.experience.map((exp, index) => (
                <div key={index} className="border-l-2 border-blue-600 pl-4">
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                    {exp.position}
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400 font-medium">
                    {exp.company} {exp.location && `• ${exp.location}`}
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-500 mt-1">
                    {formatDate(exp.startDate)} - {exp.current ? 'Present' : formatDate(exp.endDate)}
                  </p>
                  {exp.description && (
                    <p className="mt-2 text-gray-700 dark:text-gray-300 whitespace-pre-line">
                      {exp.description}
                    </p>
                  )}
                  {exp.achievements && exp.achievements.length > 0 && (
                    <ul className="mt-2 list-disc list-inside text-gray-700 dark:text-gray-300">
                      {exp.achievements.map((achievement, i) => (
                        <li key={i}>{achievement}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Education */}
        {resume.education && resume.education.length > 0 && (
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <GraduationCap className="w-6 h-6 text-green-600" />
              Education
            </h2>
            <div className="space-y-4">
              {resume.education.map((edu, index) => (
                <div key={index} className="border-l-2 border-green-600 pl-4">
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                    {edu.degree} {edu.field && `in ${edu.field}`}
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400 font-medium">
                    {edu.institution}
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-500 mt-1">
                    {formatDate(edu.startDate)} - {edu.current ? 'Present' : formatDate(edu.endDate)}
                    {edu.gpa && ` • GPA: ${edu.gpa}`}
                  </p>
                  {edu.description && (
                    <p className="mt-2 text-gray-700 dark:text-gray-300">
                      {edu.description}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Skills */}
        {resume.skills && (
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <Code className="w-6 h-6 text-purple-600" />
              Skills
            </h2>
            <div className="space-y-3">
              {resume.skills.technical && resume.skills.technical.length > 0 && (
                <div>
                  <h3 className="font-semibold text-gray-700 dark:text-gray-300 mb-2">Technical Skills</h3>
                  <div className="flex flex-wrap gap-2">
                    {resume.skills.technical.map((skill, index) => (
                      <span
                        key={index}
                        className="px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-full text-sm"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {resume.skills.soft && resume.skills.soft.length > 0 && (
                <div>
                  <h3 className="font-semibold text-gray-700 dark:text-gray-300 mb-2">Soft Skills</h3>
                  <div className="flex flex-wrap gap-2">
                    {resume.skills.soft.map((skill, index) => (
                      <span
                        key={index}
                        className="px-3 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded-full text-sm"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {resume.skills.languages && resume.skills.languages.length > 0 && (
                <div>
                  <h3 className="font-semibold text-gray-700 dark:text-gray-300 mb-2">Languages</h3>
                  <div className="flex flex-wrap gap-2">
                    {resume.skills.languages.map((skill, index) => (
                      <span
                        key={index}
                        className="px-3 py-1 bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 rounded-full text-sm"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Projects */}
        {resume.projects && resume.projects.length > 0 && (
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <Code className="w-6 h-6 text-orange-600" />
              Projects
            </h2>
            <div className="space-y-4">
              {resume.projects.map((project, index) => (
                <div key={index} className="border-l-2 border-orange-600 pl-4">
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                    {project.name}
                  </h3>
                  {project.description && (
                    <p className="mt-2 text-gray-700 dark:text-gray-300">
                      {project.description}
                    </p>
                  )}
                  {project.technologies && project.technologies.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {project.technologies.map((tech, i) => (
                        <span
                          key={i}
                          className="px-2 py-1 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded text-xs"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="flex gap-4 mt-2 text-sm">
                    {project.url && (
                      <a
                        href={project.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline"
                      >
                        Live Demo
                      </a>
                    )}
                    {project.githubUrl && (
                      <a
                        href={project.githubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-gray-600 dark:text-gray-400 hover:underline"
                      >
                        GitHub
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Certifications */}
        {resume.certifications && resume.certifications.length > 0 && (
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <Award className="w-6 h-6 text-yellow-600" />
              Certifications
            </h2>
            <div className="space-y-3">
              {resume.certifications.map((cert, index) => (
                <div key={index} className="flex items-start gap-3">
                  <Award className="w-5 h-5 text-yellow-600 mt-1" />
                  <div>
                    <h3 className="font-semibold text-gray-900 dark:text-white">
                      {cert.name}
                    </h3>
                    <p className="text-gray-600 dark:text-gray-400 text-sm">
                      {cert.issuer} • {formatDate(cert.date)}
                    </p>
                    {cert.url && (
                      <a
                        href={cert.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline text-sm"
                      >
                        View Credential
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ResumeViewPage;
