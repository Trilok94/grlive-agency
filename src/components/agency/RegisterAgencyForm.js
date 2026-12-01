import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import { 
  FaUpload, 
  FaSpinner, 
  FaTrash, 
  FaCheckCircle, 
  FaBuilding, 
  FaEnvelope, 
  FaFileAlt, 
  FaInfoCircle,
  FaUser,
  FaGlobe,
  FaMapMarkerAlt,
  FaIdCard,
  FaChevronDown,
  FaUniversity,
  FaImage,
  FaUserShield
} from 'react-icons/fa';
import { toast } from 'react-toastify';
import Parse from 'parse';
import { useTranslation } from 'react-i18next';
import { agencyService } from '../../services/agencyService';
import { authService } from '../../services/ParseService';
import PayoutMethod from '../../models/PayoutMethod';
import { countries } from '../../utils/helpers';

const RegisterAgencyForm = ({ onSuccessfulSubmission }) => {
  const { t } = useTranslation();
  const [step, setStep] = useState(1);
  const [admins, setAdmins] = useState([]);
  const [loadingAdmins, setLoadingAdmins] = useState(true);

  const [formData, setFormData] = useState({
    adminId: '',
    agencyName: '',
    contactEmail: '',
    firstName: '',
    lastName: '',
    country: '',
    address: '',
    identityDocuments: [],
    // Company details
    companyName: '',
    companyRegistrationNumber: '',
    companyTaxId: '',
    companyAddress: '',
    companyCity: '',
    companyPostalCode: '',
    companyCountry: '',
    // Banking details
    bankAccountName: '',
    bankAccountSurname: '',
    bankingEmail: '',
    bankingCountry: '',
    bankingCity: '',
    bankName: '',
    accountId: '',
    phoneNumber: '',
  });

  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionStatus, setSubmissionStatus] = useState('idle'); // idle, submitting, submitted
  const [documentPreviews, setDocumentPreviews] = useState([]);
  const [documentError, setDocumentError] = useState('');

  useEffect(() => {
    const currentUser = authService.getCurrentUser();
    if (currentUser) {
      const userEmail = currentUser.get('email') || '';
      setFormData(prev => ({
        ...prev,
        contactEmail: userEmail,
        bankingEmail: userEmail,
      }));
    }

    const loadAdmins = async () => {
      setLoadingAdmins(true);
      try {
        const list = await agencyService.getAdmins();
        setAdmins(list);
      } catch (error) {
        console.error('Failed to load admins:', error);
        toast.error(t('agency.register.errors.loadAdmins', 'Failed to load admin list'));
      } finally {
        setLoadingAdmins(false);
      }
    };

    loadAdmins();
  }, [t]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleLogoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const maxSize = 1 * 1024 * 1024;
    if (file.size > maxSize) {
      toast.error(t('settings.logoTooLarge') || 'Logo file is too large. Maximum size is 1MB.');
      e.target.value = null;
      return;
    }

    const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/svg+xml'];
    if (!validTypes.includes(file.type)) {
      toast.error(t('settings.invalidLogoFormat') || 'Invalid logo format. Please use JPG, PNG, GIF or SVG.');
      e.target.value = null;
      return;
    }

    setLogoFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setLogoPreview(reader.result);
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    const validTypes = ['image/jpeg', 'image/png', 'application/pdf'];
    const maxSize = 5 * 1024 * 1024; // 5MB
    
    if (!validTypes.includes(file.type)) {
      setDocumentError(t('agency.register.errors.invalidDocumentType'));
      return;
    }
    
    if (file.size > maxSize) {
      setDocumentError(t('agency.register.errors.documentTooLarge'));
      return;
    }
    
    setDocumentError('');
    
    const preview = {
      id: Date.now(),
      file,
      preview: URL.createObjectURL(file),
      type: file.type
    };
    
    setFormData(prev => ({
      ...prev,
      identityDocuments: [...prev.identityDocuments, file]
    }));
    setDocumentPreviews(prev => [...prev, preview]);
  };

  const removeDocument = (id) => {
    const indexToRemove = documentPreviews.findIndex(preview => preview.id === id);
    setDocumentPreviews(prev => prev.filter(preview => preview.id !== id));
    if (indexToRemove !== -1) {
      setFormData(prev => ({
        ...prev,
        identityDocuments: prev.identityDocuments.filter((_, index) => index !== indexToRemove)
      }));
    }
  };

  const validateStep1 = () => {
    if (!formData.adminId) {
      toast.error(t('agency.register.errors.selectAdmin', 'Please select an admin'));
      return false;
    }
    if (!formData.agencyName || !formData.firstName || !formData.lastName || !formData.country || !formData.address || !formData.contactEmail) {
      toast.error(t('agency.register.errors.missingFields', 'Please fill in all required fields'));
      return false;
    }
    if (formData.identityDocuments.length === 0) {
      setDocumentError(t('agency.register.errors.documentUpload'));
      toast.error(t('agency.register.errors.documentUpload'));
      return false;
    }
    return true;
  };

  const validateStep2 = () => {
    if (!logoFile) {
      toast.error(t('settings.pleaseUploadLogo'));
      return false;
    }
    if (!formData.companyName) {
      toast.error(t('settings.pleaseEnterCompanyName'));
      return false;
    }
    if (!formData.companyRegistrationNumber) {
      toast.error(t('settings.pleaseEnterCompanyRegistrationNumber'));
      return false;
    }
    if (!formData.companyTaxId) {
      toast.error(t('settings.pleaseEnterCompanyTaxId'));
      return false;
    }
    if (!formData.companyAddress) {
      toast.error(t('settings.pleaseEnterCompanyAddress'));
      return false;
    }
    if (!formData.companyCity) {
      toast.error(t('settings.pleaseEnterCompanyCity'));
      return false;
    }
    if (!formData.companyPostalCode) {
      toast.error(t('settings.pleaseEnterCompanyPostalCode'));
      return false;
    }
    if (!formData.companyCountry) {
      toast.error(t('settings.pleaseSelectCompanyCountry'));
      return false;
    }
    return true;
  };

  const validateStep3 = () => {
    if (!formData.bankAccountName) {
      toast.error(t('settings.pleaseEnterBankAccountName'));
      return false;
    }
    if (!formData.bankAccountSurname) {
      toast.error(t('settings.pleaseEnterBankAccountSurname'));
      return false;
    }
    if (!formData.bankingEmail) {
      toast.error(t('settings.pleaseEnterBankingEmail'));
      return false;
    }
    if (!formData.bankingCountry) {
      toast.error(t('settings.pleaseSelectBankingCountry'));
      return false;
    }
    if (!formData.bankingCity) {
      toast.error(t('settings.pleaseEnterBankingCity'));
      return false;
    }
    if (!formData.accountId) {
      toast.error(t('settings.pleaseEnterAccountId'));
      return false;
    }
    if (!formData.bankName) {
      toast.error(t('settings.pleaseEnterBankName'));
      return false;
    }
    if (!formData.phoneNumber) {
      toast.error(t('settings.pleaseEnterPhoneNumber'));
      return false;
    }
    return true;
  };

  const handleNextStep = () => {
    if (step === 1 && validateStep1()) {
      setStep(2);
    } else if (step === 2 && validateStep2()) {
      setStep(3);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateStep1() || !validateStep2() || !validateStep3()) {
      return;
    }

    setIsSubmitting(true);
    setSubmissionStatus('submitting');

    try {
      let currentUser = authService.getCurrentUser();
      if (!currentUser) {
        throw new Error(t('agency.register.errors.notLoggedIn'));
      }
      
      if (!(currentUser instanceof Parse.User)) {
        const userId = currentUser.id || currentUser.objectId;
        if (!userId) throw new Error('No user ID available');
        const userQuery = new Parse.Query(Parse.User);
        currentUser = await userQuery.get(userId);
      }

      const parseFiles = await Promise.all(formData.identityDocuments.map(async (file, index) => {
        const fileType = file.type;
        let fileExtension = '.jpg';
        if (fileType === 'application/pdf') fileExtension = '.pdf';
        else if (fileType === 'image/png') fileExtension = '.png';

        const parseFile = new Parse.File(`identity_document_${index}${fileExtension}`, file);
        await parseFile.save();
        return parseFile;
      }));

      let logoParseFile = null;
      if (logoFile) {
        const logoName = `agency_logo_${Date.now()}_${logoFile.name}`;
        logoParseFile = new Parse.File(logoName, logoFile);
        await logoParseFile.save();
      }

      const paymentMethodData = {
        type: PayoutMethod.paymentMethods.VALLET,
        accountName: formData.bankAccountName,
        accountSurname: formData.bankAccountSurname,
        email: formData.bankingEmail,
        country: formData.bankingCountry,
        city: formData.bankingCity,
        accountId: formData.accountId,
        bankName: formData.bankName,
        phoneNumber: formData.phoneNumber,
      };

      const result = await agencyService.submitAgencyRegistration({
        user: currentUser,
        adminId: formData.adminId,
        agencyName: formData.agencyName,
        contactEmail: formData.contactEmail,
        firstName: formData.firstName,
        lastName: formData.lastName,
        country: formData.country,
        address: formData.address,
        paymentMethod: 'bank_transfer',
        docsFiles: parseFiles,
        logo: logoParseFile,
        companyName: formData.companyName,
        companyRegistrationNumber: formData.companyRegistrationNumber,
        companyTaxId: formData.companyTaxId,
        companyAddress: formData.companyAddress,
        companyCity: formData.companyCity,
        companyPostalCode: formData.companyPostalCode,
        companyCountry: formData.companyCountry,
        paymentMethodData,
      });

      setSubmissionStatus('submitted');
      if (onSuccessfulSubmission) {
        onSuccessfulSubmission(result);
      }
    } catch (error) {
      console.error('Error submitting agency registration:', error);
      toast.error(t('agency.register.errors.submission') || 'Error submitting registration');
      setSubmissionStatus('idle');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submissionStatus === 'submitted') {
    return (
      <Container>
        <SubmissionReviewContainer>
          <FaCheckCircle style={{ color: '#4CAF50', fontSize: '5rem', marginBottom: '1rem' }} />
          <h2>{t('agency.register.submissionStatus.submitted')}</h2>
          <StatusMessage $status="in_review">
            <FaInfoCircle /> {t('agency.register.submissionStatus.inReview')}
          </StatusMessage>
          <ReviewDetails>
            <h3>{t('agency.register.submissionStatus.detailsTitle')}</h3>
            <ul>
              <li><FaBuilding /> {formData.agencyName}</li>
              <li><FaEnvelope /> {formData.contactEmail}</li>
            </ul>
          </ReviewDetails>
          <p style={{ fontWeight: '500', color: '#1a2a6c' }}>
            {t('agency.register.submissionStatus.reviewMessage')}
          </p>
        </SubmissionReviewContainer>
      </Container>
    );
  }

  return (
    <Container>
      <h1>{t('agency.register.title')}</h1>

      <StepIndicator>
        <StepBadge $active={step === 1} $completed={step > 1} onClick={() => setStep(1)}>
          1. {t('agency.register.steps.basicInfo', 'Agency & ID')}
        </StepBadge>
        <StepBadge $active={step === 2} $completed={step > 2} onClick={() => step > 2 && setStep(2)}>
          2. {t('settings.companyInfo', 'Company Info')}
        </StepBadge>
        <StepBadge $active={step === 3} $completed={false}>
          3. {t('settings.bankingInfo', 'Banking Info')}
        </StepBadge>
      </StepIndicator>
      
      <Form onSubmit={handleSubmit}>
        {step === 1 && (
          <>
            <FormGroup>
              <Label htmlFor="adminId"><FaUserShield /> {t('agency.register.formFields.selectAdmin', 'Select Admin')} *</Label>
              <SelectWrapper>
                <CountrySelect
                  id="adminId"
                  name="adminId"
                  value={formData.adminId}
                  onChange={handleInputChange}
                  required
                  disabled={loadingAdmins}
                >
                  <option value="">
                    {loadingAdmins
                      ? t('common.loading', 'Loading...')
                      : t('agency.register.formFields.selectAdminPlaceholder', 'Select an admin to register under')}
                  </option>
                  {admins.map(admin => (
                    <option key={admin.id} value={admin.id}>
                      {admin.name}{admin.username ? ` (@${admin.username})` : ''}
                    </option>
                  ))}
                </CountrySelect>
                <SelectIcon>
                  <FaChevronDown />
                </SelectIcon>
              </SelectWrapper>
            </FormGroup>

            <FormGroup>
              <Label htmlFor="agencyName"><FaBuilding /> {t('agency.register.formFields.agencyName')} *</Label>
              <Input
                type="text"
                id="agencyName"
                name="agencyName"
                value={formData.agencyName}
                onChange={handleInputChange}
                required
                placeholder={t('agency.register.formFields.agencyNamePlaceholder') || 'Enter your agency name'}
              />
            </FormGroup>

            <FormGroup>
              <Label htmlFor="firstName"><FaUser /> {t('agency.register.formFields.firstName') || 'First Name'} *</Label>
              <Input
                type="text"
                id="firstName"
                name="firstName"
                value={formData.firstName}
                onChange={handleInputChange}
                required
                placeholder={t('agency.register.formFields.firstNamePlaceholder') || 'Enter your first name'}
              />
            </FormGroup>

            <FormGroup>
              <Label htmlFor="lastName"><FaUser /> {t('agency.register.formFields.lastName') || 'Last Name'} *</Label>
              <Input
                type="text"
                id="lastName"
                name="lastName"
                value={formData.lastName}
                onChange={handleInputChange}
                required
                placeholder={t('agency.register.formFields.lastNamePlaceholder') || 'Enter your last name'}
              />
            </FormGroup>

            <FormGroup>
              <Label htmlFor="country"><FaGlobe /> {t('agency.register.formFields.country') || 'Country'} *</Label>
              <SelectWrapper>
                <CountrySelect
                  id="country"
                  name="country"
                  value={formData.country}
                  onChange={handleInputChange}
                  required
                >
                  <option value="">{t('agency.register.formFields.countryPlaceholder') || 'Select your country'}</option>
                  {countries.map(country => (
                    <option key={country.value} value={country.value}>{country.label}</option>
                  ))}
                </CountrySelect>
                <SelectIcon>
                  <FaChevronDown />
                </SelectIcon>
              </SelectWrapper>
            </FormGroup>

            <FormGroup>
              <Label htmlFor="address"><FaMapMarkerAlt /> {t('agency.register.formFields.address') || 'Address'} *</Label>
              <TextArea
                id="address"
                name="address"
                value={formData.address}
                onChange={handleInputChange}
                required
                placeholder={t('agency.register.formFields.addressPlaceholder') || 'Enter your address'}
              />
            </FormGroup>

            <FormGroup>
              <Label htmlFor="contactEmail"><FaEnvelope /> {t('agency.register.formFields.contactEmail')} *</Label>
              <Input
                type="email"
                id="contactEmail"
                name="contactEmail"
                value={formData.contactEmail}
                onChange={handleInputChange}
                required
                placeholder={t('agency.register.formFields.contactEmailPlaceholder') || 'Enter your contact email'}
              />
            </FormGroup>

            <FormGroup>
              <Label><FaIdCard /> {t('agency.register.formFields.identityDocument') || 'Identity Document'} *</Label>
              <FileUploadContainer>
                <FileInput 
                  type="file" 
                  id="identityDocument" 
                  name="identityDocument"
                  accept=".jpg,.jpeg,.png,.pdf"
                  onChange={handleFileChange} 
                />
                <FileInputLabel htmlFor="identityDocument">
                  <FaUpload /> {t('agency.register.formFields.uploadIdentity') || 'Upload Identity Document'}
                </FileInputLabel>
                
                <DocumentPreviewContainer>
                  {documentPreviews.map(preview => (
                    <DocumentPreviewItem key={preview.id}>
                      {preview.type.includes('pdf') ? (
                        <PDFPlaceholder>
                          <FaFileAlt />
                          PDF
                        </PDFPlaceholder>
                      ) : (
                        <img src={preview.preview} alt="Document preview" />
                      )}
                      <RemoveButton type="button" onClick={() => removeDocument(preview.id)}>
                        <FaTrash /> 
                      </RemoveButton>
                    </DocumentPreviewItem>
                  ))}
                </DocumentPreviewContainer>
              </FileUploadContainer>
              <DocumentInstructions>
                {t('agency.register.formFields.identityDocumentInstructions') || 'Please upload a clear image of your identity document (passport, ID card, driver\'s license)'}
              </DocumentInstructions>
              {documentError && <ErrorMessage><FaInfoCircle /> {documentError}</ErrorMessage>}
            </FormGroup>

            <SubmitButton type="button" onClick={handleNextStep}>
              {t('common.next', 'Next: Company Info')}
            </SubmitButton>
          </>
        )}

        {step === 2 && (
          <>
            <FormGroup>
              <Label><FaImage /> {t('settings.agencyLogo', 'Agency Logo')} *</Label>
              <FileUploadContainer>
                <FileInput
                  type="file"
                  id="agencyLogo"
                  accept=".jpg,.jpeg,.png,.gif,.svg"
                  onChange={handleLogoChange}
                />
                <FileInputLabel htmlFor="agencyLogo">
                  <FaUpload /> {t('settings.uploadLogo', 'Upload Company Logo')}
                </FileInputLabel>
                {logoPreview && (
                  <DocumentPreviewContainer>
                    <DocumentPreviewItem>
                      <img src={logoPreview} alt="Logo preview" />
                    </DocumentPreviewItem>
                  </DocumentPreviewContainer>
                )}
              </FileUploadContainer>
            </FormGroup>

            <FormGroup>
              <Label htmlFor="companyName"><FaBuilding /> {t('settings.companyName', 'Company Name')} *</Label>
              <Input
                type="text"
                id="companyName"
                name="companyName"
                value={formData.companyName}
                onChange={handleInputChange}
                required
                placeholder={t('settings.companyNamePlaceholder', 'Enter company name')}
              />
            </FormGroup>

            <FormGroup>
              <Label htmlFor="companyRegistrationNumber"><FaFileAlt /> {t('settings.companyRegistrationNumber', 'Registration Number')} *</Label>
              <Input
                type="text"
                id="companyRegistrationNumber"
                name="companyRegistrationNumber"
                value={formData.companyRegistrationNumber}
                onChange={handleInputChange}
                required
                placeholder={t('settings.companyRegistrationNumberPlaceholder', 'Enter registration number')}
              />
            </FormGroup>

            <FormGroup>
              <Label htmlFor="companyTaxId"><FaIdCard /> {t('settings.companyTaxId', 'Tax ID')} *</Label>
              <Input
                type="text"
                id="companyTaxId"
                name="companyTaxId"
                value={formData.companyTaxId}
                onChange={handleInputChange}
                required
                placeholder={t('settings.companyTaxIdPlaceholder', 'Enter tax ID')}
              />
            </FormGroup>

            <FormGroup>
              <Label htmlFor="companyAddress"><FaMapMarkerAlt /> {t('settings.companyAddress', 'Company Address')} *</Label>
              <Input
                type="text"
                id="companyAddress"
                name="companyAddress"
                value={formData.companyAddress}
                onChange={handleInputChange}
                required
                placeholder={t('settings.companyAddressPlaceholder', 'Enter company address')}
              />
            </FormGroup>

            <FormGroup>
              <Label htmlFor="companyCity"><FaMapMarkerAlt /> {t('settings.companyCity', 'Company City')} *</Label>
              <Input
                type="text"
                id="companyCity"
                name="companyCity"
                value={formData.companyCity}
                onChange={handleInputChange}
                required
                placeholder={t('settings.companyCityPlaceholder', 'Enter city')}
              />
            </FormGroup>

            <FormGroup>
              <Label htmlFor="companyPostalCode"><FaMapMarkerAlt /> {t('settings.companyPostalCode', 'Postal Code')} *</Label>
              <Input
                type="text"
                id="companyPostalCode"
                name="companyPostalCode"
                value={formData.companyPostalCode}
                onChange={handleInputChange}
                required
                placeholder={t('settings.companyPostalCodePlaceholder', 'Enter postal code')}
              />
            </FormGroup>

            <FormGroup>
              <Label htmlFor="companyCountry"><FaGlobe /> {t('settings.companyCountry', 'Company Country')} *</Label>
              <SelectWrapper>
                <CountrySelect
                  id="companyCountry"
                  name="companyCountry"
                  value={formData.companyCountry}
                  onChange={handleInputChange}
                  required
                >
                  <option value="">{t('settings.selectCountry', 'Select country')}</option>
                  {countries.map(country => (
                    <option key={country.value} value={country.value}>{country.label}</option>
                  ))}
                </CountrySelect>
                <SelectIcon>
                  <FaChevronDown />
                </SelectIcon>
              </SelectWrapper>
            </FormGroup>

            <ButtonRow>
              <SecondaryButton type="button" onClick={() => setStep(1)}>
                {t('common.back', 'Back')}
              </SecondaryButton>
              <SubmitButton type="button" onClick={handleNextStep}>
                {t('common.next', 'Next: Banking Info')}
              </SubmitButton>
            </ButtonRow>
          </>
        )}

        {step === 3 && (
          <>
            <FormGroup>
              <Label htmlFor="bankAccountName"><FaUser /> {t('settings.bankAccountName', 'Account Holder First Name')} *</Label>
              <Input
                type="text"
                id="bankAccountName"
                name="bankAccountName"
                value={formData.bankAccountName}
                onChange={handleInputChange}
                required
                placeholder={t('settings.bankAccountNamePlaceholder', 'Enter account holder first name')}
              />
            </FormGroup>

            <FormGroup>
              <Label htmlFor="bankAccountSurname"><FaUser /> {t('settings.bankAccountSurname', 'Account Holder Last Name')} *</Label>
              <Input
                type="text"
                id="bankAccountSurname"
                name="bankAccountSurname"
                value={formData.bankAccountSurname}
                onChange={handleInputChange}
                required
                placeholder={t('settings.bankAccountSurnamePlaceholder', 'Enter account holder last name')}
              />
            </FormGroup>

            <FormGroup>
              <Label htmlFor="bankingEmail"><FaEnvelope /> {t('settings.bankingEmail', 'Banking Email')} *</Label>
              <Input
                type="email"
                id="bankingEmail"
                name="bankingEmail"
                value={formData.bankingEmail}
                onChange={handleInputChange}
                required
                placeholder={t('settings.bankingEmailPlaceholder', 'Enter banking email')}
              />
            </FormGroup>

            <FormGroup>
              <Label htmlFor="bankingCountry"><FaGlobe /> {t('settings.bankingCountry', 'Banking Country')} *</Label>
              <SelectWrapper>
                <CountrySelect
                  id="bankingCountry"
                  name="bankingCountry"
                  value={formData.bankingCountry}
                  onChange={handleInputChange}
                  required
                >
                  <option value="">{t('settings.selectCountry', 'Select country')}</option>
                  {countries.map(country => (
                    <option key={country.value} value={country.value}>{country.label}</option>
                  ))}
                </CountrySelect>
                <SelectIcon>
                  <FaChevronDown />
                </SelectIcon>
              </SelectWrapper>
            </FormGroup>

            <FormGroup>
              <Label htmlFor="bankingCity"><FaMapMarkerAlt /> {t('settings.bankingCity', 'Banking City')} *</Label>
              <Input
                type="text"
                id="bankingCity"
                name="bankingCity"
                value={formData.bankingCity}
                onChange={handleInputChange}
                required
                placeholder={t('settings.bankingCityPlaceholder', 'Enter city')}
              />
            </FormGroup>

            <FormGroup>
              <Label htmlFor="bankName"><FaUniversity /> {t('settings.bankName', 'Bank Name')} *</Label>
              <Input
                type="text"
                id="bankName"
                name="bankName"
                value={formData.bankName}
                onChange={handleInputChange}
                required
                placeholder={t('settings.bankNamePlaceholder', 'Enter bank name')}
              />
            </FormGroup>

            <FormGroup>
              <Label htmlFor="accountId"><FaUniversity /> {t('settings.accountId', 'Account Number / IBAN')} *</Label>
              <Input
                type="text"
                id="accountId"
                name="accountId"
                value={formData.accountId}
                onChange={handleInputChange}
                required
                placeholder={t('settings.accountIdPlaceholder', 'Enter account number or IBAN')}
              />
            </FormGroup>

            <FormGroup>
              <Label htmlFor="phoneNumber"><FaInfoCircle /> {t('settings.phoneNumber', 'Phone Number')} *</Label>
              <Input
                type="tel"
                id="phoneNumber"
                name="phoneNumber"
                value={formData.phoneNumber}
                onChange={handleInputChange}
                required
                placeholder={t('settings.phoneNumberPlaceholder', 'Enter phone number')}
              />
            </FormGroup>

            <ButtonRow>
              <SecondaryButton type="button" onClick={() => setStep(2)} disabled={isSubmitting}>
                {t('common.back', 'Back')}
              </SecondaryButton>
              <SubmitButton type="submit" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <FaSpinner className="spinner" />
                    {t('agency.register.submissionStatus.submitting')}
                  </>
                ) : (
                  t('agency.register.submissionStatus.idle')
                )}
              </SubmitButton>
            </ButtonRow>
          </>
        )}
      </Form>
    </Container>
  );
};

const Container = styled.div`
  max-width: 650px;
  margin: 1rem auto;
  padding: 1.5rem;
  background: rgba(255, 255, 255, 0.95);
  border-radius: 12px;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.2);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.3);
  animation: fadeInAnimation 0.5s ease-out;

  h1 {
    color: #1a2a6c;
    margin-bottom: 1.5rem;
    font-size: 1.5rem;
    text-align: center;
  }
`;

const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: 1.2rem;
  animation: fadeInAnimation 0.6s ease-out;
`;

const FormGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  position: relative;
  transition: all 0.3s ease;
  
  &:hover {
    transform: translateY(-2px);
  }
`;

const Label = styled.label`
  font-weight: 600;
  color: #333;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  
  svg {
    color: #1a2a6c;
  }
`;

const Input = styled.input`
  padding: 0.75rem 1rem;
  border: 1px solid rgba(0, 0, 0, 0.1);
  border-radius: 6px;
  font-size: 0.9rem;
  box-shadow: 0 2px 5px rgba(0, 0, 0, 0.05);
  transition: all 0.3s ease;

  &:focus {
    outline: none;
    border-color: #1a2a6c;
    box-shadow: 0 2px 15px rgba(26, 42, 108, 0.15);
  }
  
  &:hover {
    border-color: rgba(26, 42, 108, 0.5);
  }
`;

const TextArea = styled.textarea`
  padding: 0.75rem 1rem;
  border: 1px solid rgba(0, 0, 0, 0.1);
  border-radius: 6px;
  font-size: 0.9rem;
  min-height: 80px;
  resize: vertical;
  box-shadow: 0 2px 5px rgba(0, 0, 0, 0.05);
  transition: all 0.3s ease;

  &:focus {
    outline: none;
    border-color: #1a2a6c;
    box-shadow: 0 2px 15px rgba(26, 42, 108, 0.15);
  }
  
  &:hover {
    border-color: rgba(26, 42, 108, 0.5);
  }
`;

const Select = styled.select`
  padding: 0.75rem 1rem;
  border: 1px solid rgba(0, 0, 0, 0.1);
  border-radius: 6px;
  font-size: 0.9rem;
  background: white;
  box-shadow: 0 2px 5px rgba(0, 0, 0, 0.05);
  transition: all 0.3s ease;
  appearance: none;
  background-image: url("data:image/svg+xml;charset=UTF-8,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%231a2a6c' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3e%3cpolyline points='6 9 12 15 18 9'%3e%3c/polyline%3e%3c/svg%3e");
  background-repeat: no-repeat;
  background-position: right 0.75rem center;
  background-size: 0.8em;

  &:focus {
    outline: none;
    border-color: #1a2a6c;
    box-shadow: 0 2px 15px rgba(26, 42, 108, 0.15);
  }
  
  &:hover {
    border-color: rgba(26, 42, 108, 0.5);
  }
`;

const FileUploadContainer = styled.div`
  display: flex;
  flex-direction: column;
`;

const FileInput = styled.input`
  display: none;
`;

const FileInputLabel = styled.label`
  background: linear-gradient(135deg, #1a2a6c, #2a3a7c);
  color: white;
  padding: 8px 15px;
  border-radius: 30px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 180px;
  align-self: center;
  box-shadow: 0 3px 10px rgba(26, 42, 108, 0.3);
  transition: all 0.3s ease;
  font-weight: 500;
  font-size: 0.9rem;
  
  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 15px rgba(26, 42, 108, 0.4);
    background: linear-gradient(135deg, #2a3a7c, #3a4a8c);
  }
`;

const ErrorMessage = styled.div`
  color: #e74c3c;
  text-align: center;
  margin-top: 10px;
  padding: 8px 12px;
  background-color: rgba(231, 76, 60, 0.1);
  border-radius: 5px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-weight: 500;
  animation: fadeInAnimation 0.3s ease-out;
`;

const DocumentPreviewContainer = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
  margin-top: 1rem;
  justify-content: center;
`;

const DocumentInstructions = styled.p`
  font-size: 0.85rem;
  color: #666;
  margin-top: 0.5rem;
  font-style: italic;
`;

const SelectWrapper = styled.div`
  position: relative;
  width: 100%;
`;

const CountrySelect = styled.select`
  width: 100%;
  padding: 0.75rem 1rem;
  border: 1px solid rgba(0, 0, 0, 0.1);
  border-radius: 6px;
  font-size: 0.9rem;
  appearance: none;
  background-color: white;
  box-shadow: 0 2px 5px rgba(0, 0, 0, 0.05);
  transition: all 0.3s ease;
  cursor: pointer;

  &:focus {
    outline: none;
    border-color: #1a2a6c;
    box-shadow: 0 2px 15px rgba(26, 42, 108, 0.15);
  }
  
  &:hover {
    border-color: rgba(26, 42, 108, 0.5);
  }
`;

const SelectIcon = styled.div`
  position: absolute;
  right: 1rem;
  top: 50%;
  transform: translateY(-50%);
  pointer-events: none;
  color: #666;
  font-size: 0.8rem;
`;


const DocumentPreviewItem = styled.div`
  position: relative;
  width: 80px;
  height: 80px;
  border: 1px solid rgba(0, 0, 0, 0.1);
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 3px 10px rgba(0, 0, 0, 0.1);
  transition: all 0.3s ease;
  animation: fadeInAnimation 0.5s ease-out;

  &:hover {
    transform: scale(1.05);
    box-shadow: 0 5px 15px rgba(0, 0, 0, 0.15);
  }

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
`;

const PDFPlaceholder = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, #f0f0f0, #e0e0e0);
  color: #666;
  font-weight: 500;
  font-size: 0.9rem;
  flex-direction: column;
  gap: 8px;
  
  svg {
    font-size: 2rem;
    color: #1a2a6c;
  }
`;

const RemoveButton = styled.button`
  position: absolute;
  top: 5px;
  right: 5px;
  background-color: rgba(231, 76, 60, 0.9);
  color: white;
  border: none;
  border-radius: 50%;
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  box-shadow: 0 2px 5px rgba(0, 0, 0, 0.2);
  transition: all 0.2s ease;
  
  &:hover {
    background-color: #e74c3c;
    transform: scale(1.1);
  }
`;

const StepIndicator = styled.div`
  display: flex;
  justify-content: space-between;
  gap: 0.5rem;
  margin-bottom: 1.5rem;
  flex-wrap: wrap;
`;

const StepBadge = styled.div`
  flex: 1;
  min-width: 120px;
  text-align: center;
  padding: 0.55rem 0.75rem;
  border-radius: 8px;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: ${props => (props.$completed ? 'pointer' : 'default')};
  background: ${props =>
    props.$active
      ? 'linear-gradient(135deg, #1a2a6c, #2a3a7c)'
      : props.$completed
      ? '#d4edda'
      : '#f1f3f5'};
  color: ${props =>
    props.$active ? 'white' : props.$completed ? '#155724' : '#6c757d'};
  transition: all 0.2s ease;
`;

const ButtonRow = styled.div`
  display: flex;
  gap: 0.75rem;
  margin-top: 0.8rem;

  > button {
    flex: 1;
    margin-top: 0;
  }
`;

const SecondaryButton = styled.button`
  padding: 0.8rem;
  background: #e9ecef;
  color: #1a2a6c;
  border: none;
  border-radius: 30px;
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover:not(:disabled) {
    background: #dee2e6;
  }

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
`;

const SubmitButton = styled.button`
  padding: 0.8rem;
  background: linear-gradient(135deg, #1a2a6c, #2a3a7c);
  color: white;
  border: none;
  border-radius: 30px;
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.6rem;
  box-shadow: 0 3px 10px rgba(26, 42, 108, 0.3);
  margin-top: 0.8rem;

  &:hover:not(:disabled) {
    background: linear-gradient(135deg, #2a3a7c, #3a4a8c);
    transform: translateY(-2px);
    box-shadow: 0 5px 15px rgba(26, 42, 108, 0.4);
  }

  &:disabled {
    background: linear-gradient(135deg, #ccc, #ddd);
    cursor: not-allowed;
    box-shadow: none;
  }

  .spinner {
    animation: spin 1s linear infinite;
  }

  @keyframes spin {
    from {
      transform: rotate(0deg);
    }
    to {
      transform: rotate(360deg);
    }
  }
`;

const SubmissionReviewContainer = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  max-width: 500px;
  margin: 0 auto;
  padding: 1.5rem;
  background: rgba(255, 255, 255, 0.9);
  border-radius: 12px;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.1);
  animation: fadeInAnimation 0.5s ease-out;
`;

const ReviewDetails = styled.div`
  background: linear-gradient(135deg, #f8f9fa, #e9ecef);
  border-radius: 12px;
  padding: 1.5rem;
  margin: 1.5rem 0;
  width: 100%;
  box-shadow: 0 5px 15px rgba(0, 0, 0, 0.05);
  border: 1px solid rgba(0, 0, 0, 0.05);

  ul {
    list-style-type: none;
    padding: 0;
  }

  li {
    margin-bottom: 0.8rem;
    padding-bottom: 0.8rem;
    border-bottom: 1px solid rgba(0, 0, 0, 0.05);
    display: flex;
    align-items: center;
    gap: 0.5rem;
    
    &:last-child {
      border-bottom: none;
      margin-bottom: 0;
      padding-bottom: 0;
    }
    
    svg {
      color: #1a2a6c;
    }
  }
`;

const StatusMessage = styled.div`
  padding: 1.2rem;
  border-radius: 10px;
  margin-bottom: 1.5rem;
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 0.8rem;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.05);
  animation: fadeInAnimation 0.5s ease-out;

  ${props => {
    switch (props.$status) {
      case 'in_review':
        return 'background: #fff3cd; color: #856404; border-left: 4px solid #ffc107;';
      case 'approved':
        return 'background: #d4edda; color: #155724; border-left: 4px solid #28a745;';
      case 'rejected':
        return 'background: #f8d7da; color: #721c24; border-left: 4px solid #dc3545;';
      default:
        return '';
    }
  }}
`;

export default RegisterAgencyForm;
