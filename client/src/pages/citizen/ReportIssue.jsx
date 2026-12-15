import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import PageHeader from '../../components/common/PageHeader.jsx';
import IssueForm from '../../components/issues/IssueForm.jsx';
import { issueApi } from '../../api/services.js';
import { getErrorMessage, getFieldErrors } from '../../api/axios.js';

export default function ReportIssue() {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [serverErrors, setServerErrors] = useState({});

  const submit = async (fd) => {
    setSubmitting(true);
    setServerErrors({});
    try {
      const res = await issueApi.create(fd);
      toast.success('Complaint submitted');
      navigate(`/issues/${res.data.data._id}`);
    } catch (err) {
      setServerErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <PageHeader title="Report an issue" subtitle="Tell us what is wrong and where. The more precise the pin, the faster it gets fixed." />
      <IssueForm onSubmit={submit} submitting={submitting} serverErrors={serverErrors} />
    </>
  );
}
