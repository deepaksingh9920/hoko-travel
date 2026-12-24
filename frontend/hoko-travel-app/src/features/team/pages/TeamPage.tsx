import { useState } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { FormSelect } from '@/components/shared/FormSelect'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { ApiError, api } from '@/lib/api'
import { formatDate } from '@/lib/format'
import { queryKeys } from '@/lib/query-keys'
import { useSession } from '@/lib/session/session'
import type { MembershipItem, MembershipRole } from '@/lib/types'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { Field, FormError } from '@/pages/fields'

const inviteSchema = z.object({
  email: z.string().trim().pipe(z.email('Enter a valid email address')),
  name: z.string(),
  phone: z.string(),
  role: z.enum(['STAFF', 'OWNER']),
})

type InviteValues = z.infer<typeof inviteSchema>
const card = 'rounded-2xl border border-border bg-card px-6 py-6 max-[640px]:px-4 max-[640px]:py-4'

export function TeamPage() {
  const { user } = useSession()
  const queryClient = useQueryClient()
  const [removeTarget, setRemoveTarget] = useState<MembershipItem | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const { data, isPending, isError, refetch } = useQuery({
    queryKey: queryKeys.businesses.members(),
    queryFn: ({ signal }) => api.listMembers({ signal }),
  })

  const { register, handleSubmit, reset, control, formState: { errors, isSubmitting } } = useForm<InviteValues>({
    resolver: zodResolver(inviteSchema),
    defaultValues: { email: '', name: '', phone: '', role: 'STAFF' },
  })

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.businesses.members() })
  }

  const onInvite = async (v: InviteValues) => {
    setError(null)
    try {
      await api.inviteMember({
        email: v.email.trim(), role: v.role,
        name: v.name.trim() || undefined, phone: v.phone.trim() || undefined,
      })
      toast.success('Team member added')
      reset({ email: '', name: '', phone: '', role: 'STAFF' })
      await refresh()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not add this team member.')
    }
  }

  const onRoleChange = async (member: MembershipItem, role: MembershipRole) => {
    if (role === member.role) return
    setBusyId(member.id)
    try { await api.updateMemberRole(member.id, role); toast.success('Role updated'); await refresh() }
    catch (err) { toast.error(err instanceof ApiError ? err.message : 'Could not update this role.') }
    finally { setBusyId(null) }
  }

  const onRemove = async () => {
    if (!removeTarget) return
    setBusyId(removeTarget.id)
    try { await api.removeMember(removeTarget.id); toast.success('Team member removed'); setRemoveTarget(null); await refresh() }
    catch (err) { toast.error(err instanceof ApiError ? err.message : 'Could not remove this team member.') }
    finally { setBusyId(null) }
  }

  const members = data ?? []

  return (
    <div className="grid gap-3 [&>*]:min-w-0 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] xl:items-start">
      <section aria-label="Members" className={card}>
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Team</p>
            <h2 className="mt-2 font-display text-xl font-bold tracking-tight">Team members</h2>
            <p className="mt-1.5 text-sm text-muted-foreground">Manage who can access this workspace and what they can do.</p>
          </div>
          {data && <p className="font-mono text-[11px] text-muted-foreground">{members.length} member{members.length === 1 ? '' : 's'}</p>}
        </div>

        <div className="mt-2">
          {isPending ? (
            <div aria-busy="true" className="grid gap-2 pt-3">
              <span className="sr-only">Loading team members…</span>
              <Skeleton className="h-16 rounded-xl" /><Skeleton className="h-16 rounded-xl" />
            </div>
          ) : isError ? (
            <div role="alert" className="grid gap-2 py-4">
              <p className="text-sm font-medium text-destructive">Couldn’t load team members. Please try again.</p>
              <div><Button type="button" variant="outline" size="sm" className="rounded-xl" onClick={() => void refetch()}>Retry</Button></div>
            </div>
          ) : members.length === 0 ? (
            <p className="py-8 text-sm text-muted-foreground">No team members yet. Add the first person from the form.</p>
          ) : (
            <ul className="divide-y divide-border">
              {members.map((member) => {
                const isSelf = member.user.id === user?.id
                const title = member.user.name?.trim() || member.user.email
                return (
                  <li key={member.id} className="flex min-w-0 flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-[15px] font-semibold text-foreground">{title}</p>
                        {isSelf ? <span className="rounded-md bg-primary/10 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wide text-primary">You</span> : null}
                      </div>
                      <p className="mt-0.5 truncate text-sm text-muted-foreground">{member.user.email}</p>
                      <p className="mt-1.5 font-mono text-[11px] text-muted-foreground">Joined {formatDate(member.createdAt)}</p>
                    </div>
                    <div className="flex w-full shrink-0 items-center gap-2 sm:w-auto">
                      <label className="min-w-0 flex-1 sm:w-[132px] sm:flex-none">
                        <span className="sr-only">Role for {title}</span>
                        <Select value={member.role} disabled={isSelf || busyId === member.id} onValueChange={(v) => void onRoleChange(member, v as MembershipRole)}>
                          <SelectTrigger className="h-10 w-full" aria-label={`Role for ${title}`}><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="OWNER">Owner</SelectItem>
                            <SelectItem value="STAFF">Staff</SelectItem>
                          </SelectContent>
                        </Select>
                      </label>
                      {!isSelf && (
                        <Button type="button" variant="outline" size="sm" className="rounded-xl border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
                          disabled={busyId === member.id} aria-label={`Remove ${title}`} onClick={() => setRemoveTarget(member)}>
                          Remove
                        </Button>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </section>

      <section aria-label="Add member" className={card}>
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Add member</p>
        <h2 className="mt-2 font-display text-xl font-bold tracking-tight">Invite to workspace</h2>
        <p className="mt-2 text-sm text-muted-foreground">Add an owner or staff member by email. If they don’t have an account yet, one will be created.</p>
        <form onSubmit={handleSubmit(onInvite)} noValidate className="mt-5 grid gap-4 border-t border-border pt-5">
          <Field label="Email *" htmlFor="member-email" error={errors.email?.message}>
            <Input id="member-email" type="email" autoComplete="email" className="h-11 w-full" {...register('email')} />
          </Field>
          <Field label="Name" htmlFor="member-name">
            <Input id="member-name" autoComplete="name" className="h-11 w-full" {...register('name')} />
            <span className="mt-1.5 block text-xs text-muted-foreground">
              Required if they don’t have a Hoko account yet.
            </span>
          </Field>
          <Field label="Phone" htmlFor="member-phone">
            <Input id="member-phone" type="tel" autoComplete="tel" className="h-11 w-full font-mono" {...register('phone')} />
          </Field>
          <Field label="Role" htmlFor="member-role">
            <FormSelect name="role" control={control} id="member-role" className="h-11 w-full"
              options={[{ value: 'STAFF', label: 'Staff' }, { value: 'OWNER', label: 'Owner' }]} />
          </Field>
          <FormError message={error} />
          <div className="pt-1">
            <Button type="submit" size="lg" disabled={isSubmitting} className="h-11 w-full rounded-xl sm:w-auto sm:px-6">
              {isSubmitting ? 'Sending…' : 'Send invite'}
            </Button>
          </div>
        </form>
      </section>

      <ConfirmDialog
        open={!!removeTarget}
        title={removeTarget ? `Remove ${removeTarget.user.name?.trim() || removeTarget.user.email}?` : 'Remove this team member?'}
        description={removeTarget ? `${removeTarget.user.name?.trim() || removeTarget.user.email} will lose access to this workspace.` : ''}
        confirmLabel="Remove member"
        destructive
        onConfirm={() => void onRemove()}
        onCancel={() => setRemoveTarget(null)}
      />
    </div>
  )
}
