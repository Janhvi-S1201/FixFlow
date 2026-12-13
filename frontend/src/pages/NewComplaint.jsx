import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import ComplaintForm from '../components/ComplaintForm'
import { complaintService } from '../services/complaints'

export default function NewComplaint() {
  const navigate = useNavigate()
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (formData) => {
    setSubmitting(true)
    try {
      const data = await complaintService.create(formData)
      const id = data?._id || data?.complaint?._id || data?.id
      toast.success('Complaint submitted successfully')
      navigate(id ? `/resident/complaints/${id}` : '/resident/complaints')
    } catch (err) {
      toast.error(err.message || 'Failed to submit complaint')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Report a maintenance issue</h1>
        <p className="mt-1 text-sm text-slate-500">
          Provide as much detail as possible so the right technician can be assigned quickly.
        </p>
      </div>
      <ComplaintForm onSubmit={handleSubmit} submitting={submitting} />
    </div>
  )
}
